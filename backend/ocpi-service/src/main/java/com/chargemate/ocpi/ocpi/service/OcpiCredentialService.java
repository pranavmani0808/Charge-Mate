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
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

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

    private static final String PENDING = "HANDSHAKE_PENDING";
    private static final String ACTIVE = "ACTIVE";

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

    /**
     * We hold a token from the partner and register with them.
     *
     * Deliberately not one transaction: while answering our POST the partner calls our /versions with TOKEN_B,
     * so TOKEN_B has to be committed before the POST goes out.
     */
    public void registerCredentials(ChargingProviderEntity provider, String rawTokenA) {
        var logEntry = syncAuditLogger.start(provider, SyncType.CREDENTIALS_EXCHANGE);
        ProviderCredentialEntity cred = null;
        String previousTokenB = null;
        String previousStatus = null;
        try {
            // 1. Discover versions using TOKEN_A
            versionService.discoverAndValidate(provider, rawTokenA);
            cred = credentialRepository.findByProviderId(provider.getId())
                    .orElseThrow(() -> new OcpiClientException("Missing discovered endpoints for provider", 500, 3000));
            previousTokenB = cred.getEncryptedTokenB();
            previousStatus = cred.getCredentialStatus();
            String credentialsUrl = versionService.resolveEndpoint(cred, "credentials", "SENDER")
                    .orElseThrow(() -> new OcpiClientException("Partner credentials endpoint not discovered", 502, 3003));

            // 2. Generate TOKEN_B for the partner's requests to ChargeMate
            String tokenB = cryptoService.generateSecureToken();
            cred.setEncryptedTokenA(cryptoService.encrypt(rawTokenA));
            cred.setEncryptedTokenB(cryptoService.encrypt(tokenB));
            cred.setCredentialStatus(PENDING);
            cred = credentialRepository.save(cred);

            // 3. Send our credentials and receive TOKEN_C
            Credentials response = httpClient.post(credentialsUrl, rawTokenA, ourCredentials(tokenB), Credentials.class);
            if (response == null || response.token() == null || response.token().isBlank()) {
                throw new OcpiClientException("CPO credentials exchange did not return TOKEN_C", 502, 3000);
            }
            requireMatchingRole(provider, response);

            // 4. Encrypt TOKEN_C and discard the bootstrap TOKEN_A
            activate(cred, response.token());

            // Endpoints may differ once registered
            versionService.discoverAndValidate(provider, response.token());
            markRegistered(provider);

            syncAuditLogger.complete(logEntry, SyncStatus.SUCCESS, 1, 200, null);
            log.info("OCPI credentials exchange completed for provider={}", provider.getProviderName());
        } catch (RuntimeException ex) {
            if (cred != null && PENDING.equals(cred.getCredentialStatus())) {
                // Leave a working connection as it was when a re-registration fails
                cred.setEncryptedTokenA(null);
                cred.setEncryptedTokenB(previousTokenB);
                cred.setCredentialStatus(previousStatus);
                credentialRepository.save(cred);
            }
            int code = ex instanceof OcpiClientException oce ? oce.getHttpStatus() : 500;
            syncAuditLogger.complete(logEntry, SyncStatus.FAILED, 0, code, ex.getMessage());
            throw ex;
        }
    }

    /** The partner registers with us: returns the one-time token to hand to them. */
    public String issueRegistrationToken(ChargingProviderEntity provider) {
        ProviderCredentialEntity cred = credentialRepository.findByProviderId(provider.getId()).orElseGet(() -> {
            ProviderCredentialEntity c = new ProviderCredentialEntity();
            c.setProvider(provider);
            return c;
        });
        if (ACTIVE.equals(cred.getCredentialStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This partner is already connected. Disable it first to start over.");
        }
        String token = cryptoService.generateSecureToken();
        cred.setEncryptedTokenA(null);
        cred.setEncryptedTokenB(cryptoService.encrypt(token));
        cred.setEncryptedTokenC(null);
        cred.setTokenCHash(null);
        cred.setCredentialStatus(PENDING);
        credentialRepository.save(cred);
        return token;
    }

    /** Handles the partner's POST (first registration) or PUT (new token or endpoints) to our credentials module. */
    public Credentials acceptRegistration(ChargingProviderEntity provider, Credentials theirs, boolean update) {
        ProviderCredentialEntity cred = requireCredential(provider);
        boolean registered = ACTIVE.equals(cred.getCredentialStatus());
        if (registered != update) {
            throw new ResponseStatusException(HttpStatus.METHOD_NOT_ALLOWED,
                    update ? "Not registered yet, use POST" : "Already registered, use PUT");
        }
        if (!registered && cred.getEncryptedTokenA() != null) {
            throw new ResponseStatusException(HttpStatus.METHOD_NOT_ALLOWED, "ChargeMate is registering with you already");
        }
        if (theirs.token() == null || theirs.token().isBlank() || theirs.url() == null || theirs.url().isBlank()) {
            throw new IllegalArgumentException("Credentials need a token and a versions url");
        }
        requireMatchingRole(provider, theirs);

        var logEntry = syncAuditLogger.start(provider, SyncType.CREDENTIALS_EXCHANGE);
        try {
            provider.setVersionsUrl(theirs.url().trim());
            if (provider.getBaseUrl() == null || provider.getBaseUrl().isBlank()) {
                provider.setBaseUrl(theirs.url().trim());
            }
            versionService.discoverAndValidate(provider, theirs.token());

            cred = requireCredential(provider); // discovery stored the endpoints
            String tokenB = cryptoService.generateSecureToken();
            cred.setEncryptedTokenB(cryptoService.encrypt(tokenB));
            activate(cred, theirs.token());
            markRegistered(provider);
            syncAuditLogger.complete(logEntry, SyncStatus.SUCCESS, 1, 200, null);
            return ourCredentials(tokenB);
        } catch (RuntimeException ex) {
            int code = ex instanceof OcpiClientException oce ? oce.getHttpStatus() : 500;
            syncAuditLogger.complete(logEntry, SyncStatus.FAILED, 0, code, ex.getMessage());
            throw ex;
        }
    }

    public Credentials currentCredentials(ChargingProviderEntity provider) {
        return ourCredentials(cryptoService.decrypt(requireCredential(provider).getEncryptedTokenB()));
    }

    /** Forgets every token, so neither side can call the other, and hides the partner's stations. */
    public void revoke(ChargingProviderEntity provider, IntegrationStatus newStatus) {
        credentialRepository.findByProviderId(provider.getId()).ifPresent(cred -> {
            cred.setEncryptedTokenA(null);
            cred.setEncryptedTokenB(null);
            cred.setEncryptedTokenC(null);
            cred.setTokenCHash(null);
            cred.setCredentialStatus("REVOKED");
            credentialRepository.save(cred);
        });
        provider.setIntegrationStatus(newStatus);
        providerRepository.save(provider);
    }

    public boolean isConnected(ChargingProviderEntity provider) {
        return credentialRepository.findByProviderId(provider.getId())
                .map(c -> ACTIVE.equals(c.getCredentialStatus())).orElse(false);
    }

    private void activate(ProviderCredentialEntity cred, String partnerToken) {
        cred.setEncryptedTokenC(cryptoService.encrypt(partnerToken));
        cred.setTokenCHash(cryptoService.sha256Hex(partnerToken));
        cred.setEncryptedTokenA(null);
        cred.setCredentialStatus(ACTIVE);
        cred.setRotatedAt(Instant.now());
        credentialRepository.save(cred);
    }

    /** Connected is not the same as visible: a new partner stays hidden until an admin activates it. */
    private void markRegistered(ChargingProviderEntity provider) {
        if (provider.isSimulated()) {
            provider.setIntegrationStatus(IntegrationStatus.SIMULATED);
        } else if (!provider.getIntegrationStatus().isLive()) {
            provider.setIntegrationStatus(IntegrationStatus.REGISTERED);
        }
        providerRepository.save(provider);
    }

    /** Guards against connecting one partner's platform to another partner's record. */
    private void requireMatchingRole(ChargingProviderEntity provider, Credentials theirs) {
        List<CredentialsRole> roles = theirs.roles() == null ? List.of() : theirs.roles();
        boolean matches = roles.isEmpty() || roles.stream().anyMatch(r ->
                provider.getCountryCode().equalsIgnoreCase(r.countryCode())
                        && provider.getPartyId().equalsIgnoreCase(r.partyId()));
        if (!matches) {
            throw new IllegalArgumentException("Partner identifies as "
                    + roles.stream().map(r -> r.countryCode() + "-" + r.partyId()).toList()
                    + " but this record is for " + provider.getCountryCode() + "-" + provider.getPartyId());
        }
    }

    private Credentials ourCredentials(String token) {
        return new Credentials(token, versionsUrl(), List.of(new CredentialsRole(
                "EMSP",
                new BusinessDetails(properties.businessName(), properties.businessWebsite(), null),
                properties.partyId(),
                properties.countryCode())));
    }

    public String versionsUrl() {
        return normalizeBase(properties.publicBaseUrl()) + "/ocpi/emsp/versions";
    }

    private ProviderCredentialEntity requireCredential(ChargingProviderEntity provider) {
        return credentialRepository.findByProviderId(provider.getId())
                .orElseThrow(() -> new OcpiClientException("No credentials for " + provider.getProviderName(), 401, 2001));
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
