package com.chargemate.ocpi.ocpi.service;

import com.chargemate.ocpi.config.OcpiProperties;
import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.entity.ProviderCredentialEntity;
import com.chargemate.ocpi.domain.enums.IntegrationStatus;
import com.chargemate.ocpi.domain.enums.SyncStatus;
import com.chargemate.ocpi.domain.enums.SyncType;
import com.chargemate.ocpi.ocpi.client.OcpiClientException;
import com.chargemate.ocpi.ocpi.client.OcpiHttpClient;
import com.chargemate.ocpi.ocpi.dto.OcpiCredentialsDto.*;
import com.chargemate.ocpi.repository.ChargingProviderRepository;
import com.chargemate.ocpi.repository.ProviderCredentialRepository;
import com.chargemate.ocpi.security.CredentialCryptoService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Phase A.2: OCPI 2.2.1 Credentials Exchange & Secure Token Lifecycle.
 * Handles TOKEN_A bootstrap, issues TOKEN_B for CPO->eMSP callbacks, receives TOKEN_C,
 * and encrypts every token using AES-256-GCM before storage.
 */
@Service
public class OcpiCredentialService {

    private static final Logger log = LoggerFactory.getLogger(OcpiCredentialService.class);

    private final OcpiHttpClient httpClient;
    private final OcpiVersionService versionService;
    private final CredentialCryptoService cryptoService;
    private final ProviderCredentialRepository credentialRepository;
    private final ChargingProviderRepository providerRepository;
    private final SyncAuditLogger syncAuditLogger;
    private final OcpiProperties properties;

    public OcpiCredentialService(
            OcpiHttpClient httpClient,
            OcpiVersionService versionService,
            CredentialCryptoService cryptoService,
            ProviderCredentialRepository credentialRepository,
            ChargingProviderRepository providerRepository,
            SyncAuditLogger syncAuditLogger,
            OcpiProperties properties
    ) {
        this.httpClient = httpClient;
        this.versionService = versionService;
        this.cryptoService = cryptoService;
        this.credentialRepository = credentialRepository;
        this.providerRepository = providerRepository;
        this.syncAuditLogger = syncAuditLogger;
        this.properties = properties;
    }

    @Transactional
    public void registerCredentials(ChargingProviderEntity provider, String rawTokenA) {
        var logEntry = syncAuditLogger.start(provider, SyncType.CREDENTIALS_EXCHANGE);
        try {
            // 1. Discover versions using TOKEN_A
            versionService.discoverAndValidate(provider, rawTokenA);

            ProviderCredentialEntity cred = credentialRepository.findByProviderId(provider.getId())
                    .orElseThrow(() -> new OcpiClientException("Missing discovered endpoints for provider", 500, 3000));

            String credentialsUrl = versionService.resolveEndpoint(cred, "credentials", "CPO")
                    .orElseThrow(() -> new OcpiClientException("CPO credentials endpoint not discovered", 502, 3000));

            // 2. Generate TOKEN_B for CPO inbound push requests into ChargeMate
            String tokenB = cryptoService.generateSecureToken();
            cred.setEncryptedTokenA(cryptoService.encrypt(rawTokenA));
            cred.setEncryptedTokenB(cryptoService.encrypt(tokenB));
            cred.setCredentialStatus("HANDSHAKE_PENDING");
            credentialRepository.save(cred);

            // 3. Send ChargeMate eMSP credentials payload to CPO POST /credentials
            Credentials requestPayload = new Credentials(
                    tokenB,
                    normalizeBase(properties.publicBaseUrl()) + "/ocpi/emsp/versions",
                    List.of(new CredentialsRole(
                            "EMSP",
                            new BusinessDetails(properties.businessName(), properties.businessWebsite(), null),
                            properties.partyId(),
                            properties.countryCode()
                    ))
            );

            Credentials response = httpClient.post(credentialsUrl, rawTokenA, requestPayload, Credentials.class);
            if (response == null || response.token() == null || response.token().isBlank()) {
                throw new OcpiClientException("CPO credentials exchange did not return TOKEN_C", 502, 3000);
            }

            // 4. Encrypt TOKEN_C and discard bootstrap TOKEN_A
            cred.setEncryptedTokenC(cryptoService.encrypt(response.token()));
            cred.setTokenCHash(cryptoService.sha256Hex(response.token()));
            cred.setEncryptedTokenA(null);
            cred.setCredentialStatus("ACTIVE");
            cred.setRotatedAt(Instant.now());
            credentialRepository.save(cred);

            // Re-discover versions with TOKEN_C per OCPI 2.2.1 best practice
            versionService.discoverAndValidate(provider, response.token());

            if (!provider.isSimulated()) {
                provider.setIntegrationStatus(IntegrationStatus.ACTIVE);
            } else {
                provider.setIntegrationStatus(IntegrationStatus.SIMULATED);
            }
            providerRepository.save(provider);

            syncAuditLogger.complete(logEntry, SyncStatus.SUCCESS, 1, 200, null);
            log.info("OCPI credentials exchange completed for provider={} tokenFingerprint={}",
                    provider.getProviderName(), CredentialCryptoService.maskToken(response.token()));
        } catch (Exception ex) {
            int code = ex instanceof OcpiClientException oce ? oce.getHttpStatus() : 500;
            syncAuditLogger.complete(logEntry, SyncStatus.FAILED, 0, code, ex.getMessage());
            throw ex;
        }
    }

    public String getDecryptedAccessToken(ChargingProviderEntity provider) {
        ProviderCredentialEntity cred = credentialRepository.findByProviderId(provider.getId())
                .orElseThrow(() -> new OcpiClientException(
                        "No credentials registered for provider " + provider.getProviderName(), 401, 2001));

        if (cred.getEncryptedTokenC() != null) {
            return cryptoService.decrypt(cred.getEncryptedTokenC());
        }
        if (cred.getEncryptedTokenA() != null) {
            return cryptoService.decrypt(cred.getEncryptedTokenA());
        }
        throw new OcpiClientException("Provider credentials are missing or revoked", 401, 2001);
    }

    public ProviderCredentialEntity getCredentialRecord(ChargingProviderEntity provider) {
        return credentialRepository.findByProviderId(provider.getId()).orElse(null);
    }

    private static String normalizeBase(String baseUrl) {
        if (baseUrl == null) return "";
        return baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
    }
}
