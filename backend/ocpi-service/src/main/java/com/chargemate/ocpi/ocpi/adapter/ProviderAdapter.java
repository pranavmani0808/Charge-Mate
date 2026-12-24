package com.chargemate.ocpi.ocpi.adapter;

import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.enums.ProviderAdapterType;
import com.chargemate.ocpi.ocpi.dto.OcpiVersionDtos.SupportedModuleCheck;

import java.time.Instant;

/**
 * Modular provider abstraction allowing ChargeMate to integrate OCPI 2.2.1 CPOs,
 * mock CPO sandboxes, and future provider-specific REST adapters uniformly.
 */
public interface ProviderAdapter {

    boolean supports(ProviderAdapterType type);

    SupportedModuleCheck discoverVersions(ChargingProviderEntity provider, String bootstrapToken);

    void registerCredentials(ChargingProviderEntity provider, String tokenA);

    SyncSummary syncLocations(ChargingProviderEntity provider, Instant incrementalSince);

    SyncSummary syncTariffs(ChargingProviderEntity provider);

    SyncSummary syncSessions(ChargingProviderEntity provider, Instant incrementalSince);

    SyncSummary syncCdrs(ChargingProviderEntity provider, Instant incrementalSince);

    record SyncSummary(int recordsProcessed, boolean incremental, int rejected) {
        public SyncSummary(int recordsProcessed, boolean incremental) {
            this(recordsProcessed, incremental, 0);
        }
    }
}
