package com.chargemate.ocpi;

import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.enums.IntegrationStatus;
import com.chargemate.ocpi.domain.enums.ProviderAdapterType;
import com.chargemate.ocpi.domain.enums.SyncStatus;
import com.chargemate.ocpi.mockcpo.MockCpoController;
import com.chargemate.ocpi.ocpi.client.OcpiHttpClient;
import com.chargemate.ocpi.ocpi.client.OcpiRateLimitException;
import com.chargemate.ocpi.ocpi.service.AvailabilitySyncService;
import com.chargemate.ocpi.ocpi.service.OcpiCredentialService;
import com.chargemate.ocpi.ocpi.service.OcpiVersionService;
import com.chargemate.ocpi.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.*;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Full end-to-end integration test against the embedded Mock CPO server:
 * - OCPI Version discovery & module validation
 * - Credentials exchange & server-side encrypted storage
 * - Admin authentication enforcement & OCPI Token B webhook push authentication
 * - Paginated locations + EVSEs + Connectors + Tariffs + Sessions + CDRs sync
 * - Incremental date_from sync & connector_status_history tracking
 * - Retry with exponential backoff on transient 503 & 429 rate-limit handling
 * - Internal ChargeMate REST APIs (/api/stations/nearby, /{id}/availability, /tariffs, /providers)
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class OcpiEndToEndIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired private ChargingProviderRepository providerRepository;
    @Autowired private ProviderCredentialRepository credentialRepository;
    @Autowired private ChargingStationRepository stationRepository;
    @Autowired private ChargingEvseRepository evseRepository;
    @Autowired private ChargingConnectorRepository connectorRepository;
    @Autowired private ConnectorStatusHistoryRepository historyRepository;
    @Autowired private StationTariffRepository tariffRepository;
    @Autowired private ChargingSessionRepository sessionRepository;
    @Autowired private ChargingCdrRepository cdrRepository;
    @Autowired private ProviderSyncLogRepository syncLogRepository;

    @Autowired private com.chargemate.ocpi.security.CredentialCryptoService cryptoService;
    @Autowired private OcpiVersionService versionService;
    @Autowired private OcpiCredentialService credentialService;
    @Autowired private AvailabilitySyncService syncService;
    @Autowired private MockCpoController mockCpoController;

    private RestClient restClient;
    private String baseUrl;

    @BeforeEach
    void setup() {
        syncLogRepository.deleteAll();
        cdrRepository.deleteAll();
        sessionRepository.deleteAll();
        tariffRepository.deleteAll();
        historyRepository.deleteAll();
        connectorRepository.deleteAll();
        evseRepository.deleteAll();
        stationRepository.deleteAll();
        credentialRepository.deleteAll();
        providerRepository.deleteAll();

        mockCpoController.injectTransientFailures(0);
        mockCpoController.injectRateLimitResponses(0);

        baseUrl = "http://localhost:" + port;
        restClient = RestClient.create(baseUrl);
    }

    @Test
    void discoversVersionsExchangesCredentialsAndSyncsLocationsEndToEnd() {
        // 1. Admin authentication blocks unauthenticated provider creation
        assertThatThrownBy(() -> restClient.post()
                .uri("/api/providers")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                        "providerName", "Unauthorized Test",
                        "adapterType", "MOCK_CPO",
                        "countryCode", "IN",
                        "partyId", "BAD",
                        "baseUrl", baseUrl + "/mock-cpo/ocpi"
                ))
                .retrieve()
                .toBodilessEntity())
                .isInstanceOf(HttpClientErrorException.Unauthorized.class);

        // 2. Register Mock CPO provider using valid admin API key
        ChargingProviderEntity provider = createMockProvider();

        // 3. Phase A.1: Version discovery & validation
        var versionCheck = versionService.discoverAndValidate(provider, MockCpoController.SIMULATED_TOKEN_A);
        assertThat(versionCheck.requiredEndpointsValid()).isTrue();
        assertThat(versionCheck.version()).isEqualTo("2.2.1");

        // 4. Phase A.2: Credentials exchange (TOKEN_A -> TOKEN_C encrypted at rest)
        credentialService.registerCredentials(provider, MockCpoController.SIMULATED_TOKEN_A);
        var credRecord = credentialRepository.findByProviderId(provider.getId()).orElseThrow();
        assertThat(credRecord.getCredentialStatus()).isEqualTo("ACTIVE");
        assertThat(credRecord.getEncryptedTokenA()).isNull(); // Bootstrap token purged
        assertThat(credRecord.getEncryptedTokenC()).isNotBlank().doesNotContain(MockCpoController.SIMULATED_TOKEN_C);
        assertThat(credentialService.getDecryptedAccessToken(provider)).isEqualTo(MockCpoController.SIMULATED_TOKEN_C);

        // 5. Phase A.3 + B: Full synchronization of Locations, EVSEs, Connectors, Tariffs, Sessions, CDRs
        int syncedLocations = syncService.syncProvider(provider.getId(), true);
        assertThat(syncedLocations).isEqualTo(3);
        assertThat(stationRepository.count()).isEqualTo(3);
        assertThat(evseRepository.count()).isEqualTo(6);
        assertThat(connectorRepository.count()).isEqualTo(7);
        assertThat(historyRepository.count()).isEqualTo(6);
        assertThat(tariffRepository.count()).isEqualTo(1);
        assertThat(sessionRepository.count()).isEqualTo(1);
        assertThat(cdrRepository.count()).isEqualTo(1);

        // 6. Verify internal REST APIs (/api/stations/nearby, availability, tariffs, providers)
        String nearbyJson = restClient.get()
                .uri("/api/stations/nearby?lat=13.0067&lng=80.2206&radiusKm=15&connector=CCS2&availableOnly=true")
                .retrieve()
                .body(String.class);
        assertThat(nearbyJson)
                .contains("[SIMULATED] Guindy Fast Hub (Sandbox)")
                .contains("\"availableEvses\":1")
                .contains("\"occupiedEvses\":2")
                .contains("\"simulated\":true")
                .contains("\"modelStatus\":\"NOT_DEPLOYED\"")
                .doesNotContain(MockCpoController.SIMULATED_TOKEN_C);

        // 7. Verify incremental sync executes cleanly without duplicating records
        int incremental = syncService.syncProvider(provider.getId(), false);
        assertThat(incremental).isZero();
        assertThat(stationRepository.count()).isEqualTo(3);

        // 8. Verify inbound OCPI push webhook authentication (rejects wrong token, accepts valid TOKEN_B)
        assertThatThrownBy(() -> restClient.put()
                .uri("/ocpi/emsp/2.2.1/locations/IN/SIM/SIM-LOC-CHN-01/SIM-EVSE-CHN-2")
                .header(HttpHeaders.AUTHORIZATION, OcpiHttpClient.formatOcpiTokenHeader("wrong-token"))
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("uid", "SIM-EVSE-CHN-2", "status", "AVAILABLE", "last_updated", Instant.now().toString()))
                .retrieve()
                .toBodilessEntity())
                .isInstanceOf(HttpClientErrorException.Unauthorized.class);

        String decryptedTokenB = cryptoService.decrypt(credRecord.getEncryptedTokenB());
        assertThat(decryptedTokenB).isNotBlank();

        // Valid TOKEN_B push changes SIM-EVSE-CHN-2 from CHARGING -> AVAILABLE and records history
        restClient.put()
                .uri("/ocpi/emsp/2.2.1/locations/IN/SIM/SIM-LOC-CHN-01/SIM-EVSE-CHN-2")
                .header(HttpHeaders.AUTHORIZATION, OcpiHttpClient.formatOcpiTokenHeader(decryptedTokenB))
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("uid", "SIM-EVSE-CHN-2", "status", "AVAILABLE", "last_updated", Instant.now().toString()))
                .retrieve()
                .toBodilessEntity();
        assertThat(historyRepository.count()).isEqualTo(7);

        // 9. Verify all Section 8 station & provider endpoints respond cleanly
        var guindy = stationRepository.findByProviderIdAndOcpiLocationId(provider.getId(), "SIM-LOC-CHN-01").orElseThrow();
        String stationId = guindy.getId().toString();
        assertThat(restClient.get().uri("/api/stations/" + stationId).retrieve().body(String.class))
                .contains("SIM-EVSE-CHN-1");
        assertThat(restClient.get().uri("/api/stations/" + stationId + "/availability").retrieve().body(String.class))
                .contains("\"availableEvses\":2");
        assertThat(restClient.get().uri("/api/stations/" + stationId + "/evses").retrieve().body(String.class))
                .contains("SIM-EVSE-CHN-2");
        assertThat(restClient.get().uri("/api/stations/" + stationId + "/connectors").retrieve().body(String.class))
                .contains("CCS2");
        assertThat(restClient.get().uri("/api/stations/" + stationId + "/tariffs").retrieve().body(String.class))
                .contains("SIM-TARIFF-DC-60");
        assertThat(restClient.get().uri("/api/providers").retrieve().body(String.class))
                .contains("Simulated TN Sandbox CPO");
        assertThat(restClient.get().uri("/api/providers/" + provider.getId() + "/sync-status")
                .header("X-Admin-Key", "test-admin-key").retrieve().body(String.class))
                .contains("LOCATIONS_FULL");
    }

    @Test
    void handlesPaginatedResponsesViaLinkHeader() {
        ChargingProviderEntity provider = createMockProvider();
        credentialService.registerCredentials(provider, MockCpoController.SIMULATED_TOKEN_A);

        // Request mock CPO directly with limit=1 to verify multi-page traversal over Link header
        var testProperties = new com.chargemate.ocpi.config.OcpiProperties(
                "IN", "CHM", baseUrl, "ChargeMate", "https://chargemate.local",
                2000, 5000, 2, 50, false, 60000, null, null, null, true, 0);
        OcpiHttpClient client = new OcpiHttpClient(
                RestClient.create(),
                new tools.jackson.databind.ObjectMapper(),
                testProperties, new com.chargemate.ocpi.security.PartnerUrlPolicy(testProperties));

        var allLocations = client.getAllPaginated(
                baseUrl + "/mock-cpo/ocpi/2.2.1/locations?offset=0&limit=1",
                MockCpoController.SIMULATED_TOKEN_C,
                com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.Location.class);

        assertThat(allLocations).hasSize(3);
    }

    @Test
    void retriesTransient503ErrorsAndLogsRateLimitFailures() {
        ChargingProviderEntity provider = createMockProvider();
        credentialService.registerCredentials(provider, MockCpoController.SIMULATED_TOKEN_A);

        // Inject 2 transient 503 errors; max-retries=3 so 3rd attempt succeeds
        mockCpoController.injectTransientFailures(2);
        int syncedAfterRetry = syncService.syncProvider(provider.getId(), true);
        assertThat(syncedAfterRetry).isEqualTo(3);

        // Inject 5 consecutive 429 rate-limits (exceeding max retries) -> marks DEGRADED & logs RATE_LIMITED
        mockCpoController.injectRateLimitResponses(5);
        assertThatThrownBy(() -> syncService.syncProvider(provider.getId(), true))
                .isInstanceOf(OcpiRateLimitException.class);

        ChargingProviderEntity degraded = providerRepository.findById(provider.getId()).orElseThrow();
        assertThat(degraded.getIntegrationStatus()).isEqualTo(IntegrationStatus.DEGRADED);

        var logs = syncLogRepository.findTop20ByProviderIdOrderByStartedAtDesc(provider.getId());
        assertThat(logs).anyMatch(l -> l.getSyncStatus() == SyncStatus.RATE_LIMITED);
    }

    private ChargingProviderEntity createMockProvider() {
        ChargingProviderEntity p = new ChargingProviderEntity();
        p.setProviderName("Simulated TN Sandbox CPO");
        p.setAdapterType(ProviderAdapterType.MOCK_CPO);
        p.setCountryCode("IN");
        p.setPartyId("SIM");
        p.setBaseUrl(baseUrl + "/mock-cpo/ocpi");
        p.setVersionsUrl(baseUrl + "/mock-cpo/ocpi/versions");
        p.setSimulated(true);
        p.setIntegrationStatus(IntegrationStatus.SIMULATED);
        return providerRepository.save(p);
    }
}
