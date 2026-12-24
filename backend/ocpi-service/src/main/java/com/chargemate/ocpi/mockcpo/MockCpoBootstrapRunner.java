package com.chargemate.ocpi.mockcpo;

import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.enums.IntegrationStatus;
import com.chargemate.ocpi.domain.enums.ProviderAdapterType;
import com.chargemate.ocpi.ocpi.service.AvailabilitySyncService;
import com.chargemate.ocpi.ocpi.service.OcpiCredentialService;
import com.chargemate.ocpi.repository.ChargingProviderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Profile;
import org.springframework.context.event.EventListener;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

/**
 * Registers and performs an initial sync with the local Mock CPO sandbox in `mock-cpo` dev mode.
 * All ingested stations are explicitly marked `simulated = true` and prefixed `[SIMULATED]`.
 */
@Component
@Profile("mock-cpo")
public class MockCpoBootstrapRunner {

    private static final Logger log = LoggerFactory.getLogger(MockCpoBootstrapRunner.class);

    private final ChargingProviderRepository providerRepository;
    private final OcpiCredentialService credentialService;
    private final AvailabilitySyncService syncService;
    private final Environment environment;

    public MockCpoBootstrapRunner(
            ChargingProviderRepository providerRepository,
            OcpiCredentialService credentialService,
            AvailabilitySyncService syncService,
            Environment environment
    ) {
        this.providerRepository = providerRepository;
        this.credentialService = credentialService;
        this.syncService = syncService;
        this.environment = environment;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void seedMockSandboxOnStartup() {
        try {
            String port = environment.getProperty("local.server.port",
                    environment.getProperty("server.port", "8090"));
            String mockBase = "http://localhost:" + port + "/mock-cpo/ocpi";

            ChargingProviderEntity provider = providerRepository
                    .findByCountryCodeAndPartyId("IN", "SIM")
                    .orElseGet(() -> {
                        ChargingProviderEntity p = new ChargingProviderEntity();
                        p.setProviderName("Simulated TN Sandbox CPO");
                        p.setAdapterType(ProviderAdapterType.MOCK_CPO);
                        p.setCountryCode("IN");
                        p.setPartyId("SIM");
                        p.setBaseUrl(mockBase);
                        p.setVersionsUrl(mockBase + "/versions");
                        p.setSimulated(true);
                        p.setIntegrationStatus(IntegrationStatus.SIMULATED);
                        p.setSyncIntervalSeconds(300);
                        return providerRepository.save(p);
                    });

            credentialService.registerCredentials(provider, MockCpoController.SIMULATED_TOKEN_A);
            int synced = syncService.syncProvider(provider.getId(), true);
            log.info("Bootstrapped local SIMULATED Mock CPO sandbox: synced {} locations", synced);
        } catch (Exception ex) {
            log.warn("Mock CPO dev bootstrap skipped or deferred: {}", ex.getMessage());
        }
    }
}
