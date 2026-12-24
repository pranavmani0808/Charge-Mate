package com.chargemate.ocpi.ocpi.service;

import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.entity.ProviderCredentialEntity;
import com.chargemate.ocpi.domain.enums.IntegrationStatus;
import com.chargemate.ocpi.domain.enums.SyncStatus;
import com.chargemate.ocpi.domain.enums.SyncType;
import com.chargemate.ocpi.ocpi.client.OcpiClientException;
import com.chargemate.ocpi.ocpi.client.OcpiHttpClient;
import com.chargemate.ocpi.ocpi.dto.OcpiVersionDtos.*;
import com.chargemate.ocpi.repository.ChargingProviderRepository;
import com.chargemate.ocpi.repository.ProviderCredentialRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

import java.util.*;

/**
 * Phase A.1: OCPI Versions Discovery & Endpoint Validation.
 * Discovers CPO supported OCPI versions (prioritizing 2.2.1), retrieves endpoint details,
 * validates required CPO interface modules, and caches discovered endpoint URLs securely.
 */
@Service
public class OcpiVersionService {

    private static final Logger log = LoggerFactory.getLogger(OcpiVersionService.class);
    private static final String TARGET_VERSION = "2.2.1";

    private final OcpiHttpClient httpClient;
    private final ChargingProviderRepository providerRepository;
    private final ProviderCredentialRepository credentialRepository;
    private final SyncAuditLogger syncAuditLogger;
    private final ObjectMapper objectMapper;

    public OcpiVersionService(
            OcpiHttpClient httpClient,
            ChargingProviderRepository providerRepository,
            ProviderCredentialRepository credentialRepository,
            SyncAuditLogger syncAuditLogger,
            ObjectMapper objectMapper
    ) {
        this.httpClient = httpClient;
        this.providerRepository = providerRepository;
        this.credentialRepository = credentialRepository;
        this.syncAuditLogger = syncAuditLogger;
        this.objectMapper = objectMapper;
    }

    public SupportedModuleCheck discoverAndValidate(ChargingProviderEntity provider, String activeToken) {
        var logEntry = syncAuditLogger.start(provider, SyncType.VERSION_DISCOVERY);
        try {
            String versionsUrl = provider.getVersionsUrl() != null && !provider.getVersionsUrl().isBlank()
                    ? provider.getVersionsUrl()
                    : normalizeBase(provider.getBaseUrl()) + "/versions";

            List<VersionEntry> versions = httpClient.getList(versionsUrl, activeToken, VersionEntry.class);
            VersionEntry chosen = versions.stream()
                    .filter(v -> TARGET_VERSION.equals(v.version()))
                    .findFirst()
                    .orElseThrow(() -> new OcpiClientException(
                            "Operator does not expose required OCPI " + TARGET_VERSION + " version endpoint", 502, 3002));

            VersionDetails details = httpClient.get(chosen.url(), activeToken, VersionDetails.class);
            if (details == null || details.endpoints() == null) {
                throw new OcpiClientException("Empty OCPI version details returned from " + chosen.url(), 502, 3000);
            }

            Map<String, String> endpointMap = new LinkedHashMap<>();
            boolean hasCredentials = false;
            boolean hasLocations = false;
            boolean hasTariffs = false;
            boolean hasSessions = false;
            boolean hasCdrs = false;

            for (EndpointInfo ep : details.endpoints()) {
                if (ep.identifier() == null || ep.url() == null) continue;
                String id = ep.identifier().toLowerCase(Locale.ROOT);
                String role = normalizeRole(ep.role());
                endpointMap.put(id + ":" + role, ep.url());

                if ("credentials".equals(id)) hasCredentials = true;
                if ("locations".equals(id) && "SENDER".equals(role)) hasLocations = true;
                if ("tariffs".equals(id) && "SENDER".equals(role)) hasTariffs = true;
                if ("sessions".equals(id) && "SENDER".equals(role)) hasSessions = true;
                if ("cdrs".equals(id) && "SENDER".equals(role)) hasCdrs = true;
            }

            boolean valid = hasCredentials && hasLocations;
            if (!valid) {
                throw new OcpiClientException(
                        "OCPI 2.2.1 endpoint validation failed: missing required credentials or locations SENDER module",
                        502, 3003);
            }

            provider.setOcpiVersion(details.version() != null ? details.version() : TARGET_VERSION);
            provider.setSupportsTariffs(hasTariffs);
            provider.setSupportsSessions(hasSessions);
            provider.setSupportsCdrs(hasCdrs);
            if (provider.getIntegrationStatus() == IntegrationStatus.PENDING) {
                provider.setIntegrationStatus(IntegrationStatus.DISCOVERED);
            }
            providerRepository.save(provider);

            ProviderCredentialEntity cred = credentialRepository.findByProviderId(provider.getId())
                    .orElseGet(() -> {
                        ProviderCredentialEntity c = new ProviderCredentialEntity();
                        c.setProvider(provider);
                        return c;
                    });
            cred.setEndpointsJson(objectMapper.writeValueAsString(endpointMap));
            credentialRepository.save(cred);

            syncAuditLogger.complete(logEntry, SyncStatus.SUCCESS, details.endpoints().size(), 200, null);
            log.info("OCPI version discovery succeeded for provider={} version={} modules={}",
                    provider.getProviderName(), provider.getOcpiVersion(), endpointMap.keySet());

            return new SupportedModuleCheck(provider.getOcpiVersion(), true, details.endpoints());
        } catch (Exception ex) {
            int status = ex instanceof OcpiClientException oce ? oce.getHttpStatus() : 500;
            syncAuditLogger.complete(logEntry, SyncStatus.FAILED, 0, status, ex.getMessage());
            throw ex;
        }
    }

    public Map<String, String> readEndpointMap(ProviderCredentialEntity credential) {
        if (credential == null || credential.getEndpointsJson() == null || credential.getEndpointsJson().isBlank()) {
            return Collections.emptyMap();
        }
        try {
            @SuppressWarnings("unchecked")
            Map<String, String> map = objectMapper.readValue(credential.getEndpointsJson(), Map.class);
            return map != null ? map : Collections.emptyMap();
        } catch (Exception e) {
            return Collections.emptyMap();
        }
    }

    public Optional<String> resolveEndpoint(ProviderCredentialEntity credential, String identifier, String role) {
        Map<String, String> map = readEndpointMap(credential);
        String key = identifier.toLowerCase(Locale.ROOT) + ":" + normalizeRole(role);
        if (map.containsKey(key)) {
            return Optional.of(map.get(key));
        }
        // The spec says to disregard the role of the credentials module, and only of that one
        if (!"credentials".equalsIgnoreCase(identifier)) {
            return Optional.empty();
        }
        return map.entrySet().stream()
                .filter(e -> e.getKey().startsWith(identifier.toLowerCase(Locale.ROOT) + ":"))
                .map(Map.Entry::getValue)
                .findFirst();
    }

    /** OCPI 2.2.1 uses SENDER/RECEIVER. Some platforms send the party role instead, or nothing. */
    static String normalizeRole(String role) {
        if (role == null || role.isBlank()) return "SENDER";
        return switch (role.trim().toUpperCase(Locale.ROOT)) {
            case "CPO" -> "SENDER";
            case "EMSP" -> "RECEIVER";
            default -> role.trim().toUpperCase(Locale.ROOT);
        };
    }

    private static String normalizeBase(String baseUrl) {
        if (baseUrl == null) return "";
        return baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
    }
}
