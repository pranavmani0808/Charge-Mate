package com.chargemate.ocpi.ocpi.service;

import com.chargemate.ocpi.config.OcpiProperties;
import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.enums.IntegrationStatus;
import com.chargemate.ocpi.domain.enums.SyncStatus;
import com.chargemate.ocpi.domain.enums.SyncType;
import com.chargemate.ocpi.ocpi.adapter.ProviderAdapter;
import com.chargemate.ocpi.ocpi.adapter.ProviderRegistry;
import com.chargemate.ocpi.ocpi.client.OcpiClientException;
import com.chargemate.ocpi.ocpi.client.OcpiRateLimitException;
import com.chargemate.ocpi.repository.ChargingProviderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Orchestrates scheduled background synchronization across configured operators,
 * honoring per-provider sync intervals, incremental date_from checkpoints,
 * retry/rate-limit handling, and structured sync audit logging.
 */
@Service
public class AvailabilitySyncService {

    private static final Logger log = LoggerFactory.getLogger(AvailabilitySyncService.class);

    private final ChargingProviderRepository providerRepository;
    private final ProviderRegistry providerRegistry;
    private final SyncAuditLogger syncAuditLogger;
    private final OcpiProperties properties;
    private final Map<UUID, Boolean> inFlightSyncs = new ConcurrentHashMap<>();

    public AvailabilitySyncService(
            ChargingProviderRepository providerRepository,
            ProviderRegistry providerRegistry,
            SyncAuditLogger syncAuditLogger,
            OcpiProperties properties
    ) {
        this.providerRepository = providerRepository;
        this.providerRegistry = providerRegistry;
        this.syncAuditLogger = syncAuditLogger;
        this.properties = properties;
    }

    @Scheduled(fixedDelayString = "${chargemate.ocpi.scheduler-fixed-delay-ms:60000}")
    public void scheduledSyncCycle() {
        if (!properties.schedulerEnabled()) {
            return;
        }
        List<ChargingProviderEntity> activeProviders = providerRepository.findByIntegrationStatusIn(
                List.of(IntegrationStatus.ACTIVE, IntegrationStatus.DEGRADED, IntegrationStatus.SIMULATED));

        Instant now = Instant.now();
        for (ChargingProviderEntity provider : activeProviders) {
            if (isDueForSync(provider, now)) {
                try {
                    syncProvider(provider.getId(), false);
                } catch (Exception ex) {
                    log.warn("Scheduled sync failed for provider={}: {}", provider.getProviderName(), ex.getMessage());
                }
            }
        }
    }

    public boolean isDueForSync(ChargingProviderEntity provider, Instant now) {
        if (provider.getLastSyncAt() == null) {
            return true;
        }
        long elapsedSeconds = now.getEpochSecond() - provider.getLastSyncAt().getEpochSecond();
        return elapsedSeconds >= provider.getSyncIntervalSeconds();
    }

    public int syncProvider(UUID providerId, boolean forceFull) {
        if (Boolean.TRUE.equals(inFlightSyncs.putIfAbsent(providerId, Boolean.TRUE))) {
            log.info("Skipping duplicate concurrent sync for providerId={}", providerId);
            return 0;
        }

        ChargingProviderEntity provider = providerRepository.findById(providerId)
                .orElseThrow(() -> new IllegalArgumentException("Unknown provider: " + providerId));

        Instant incrementalSince = (!forceFull && provider.getLastSyncAt() != null) ? provider.getLastSyncAt() : null;
        SyncType locSyncType = incrementalSince == null ? SyncType.LOCATIONS_FULL : SyncType.LOCATIONS_INCREMENTAL;
        var locLog = syncAuditLogger.start(provider, locSyncType);

        try {
            ProviderAdapter adapter = providerRegistry.resolve(provider.getAdapterType());
            ProviderAdapter.SyncSummary locResult = adapter.syncLocations(provider, incrementalSince);
            syncAuditLogger.complete(locLog, SyncStatus.SUCCESS, locResult.recordsProcessed(), 200, null);

            if (provider.isSupportsTariffs()) {
                var tLog = syncAuditLogger.start(provider, SyncType.TARIFFS);
                try {
                    var tRes = adapter.syncTariffs(provider);
                    syncAuditLogger.complete(tLog, SyncStatus.SUCCESS, tRes.recordsProcessed(), 200, null);
                } catch (Exception ex) {
                    syncAuditLogger.complete(tLog, SyncStatus.FAILED, 0, extractStatus(ex), ex.getMessage());
                }
            }

            if (provider.isSupportsSessions()) {
                var sLog = syncAuditLogger.start(provider, SyncType.SESSIONS);
                try {
                    var sRes = adapter.syncSessions(provider, incrementalSince);
                    syncAuditLogger.complete(sLog, SyncStatus.SUCCESS, sRes.recordsProcessed(), 200, null);
                } catch (Exception ex) {
                    syncAuditLogger.complete(sLog, SyncStatus.FAILED, 0, extractStatus(ex), ex.getMessage());
                }
            }

            if (provider.isSupportsCdrs()) {
                var cLog = syncAuditLogger.start(provider, SyncType.CDRS);
                try {
                    var cRes = adapter.syncCdrs(provider, incrementalSince);
                    syncAuditLogger.complete(cLog, SyncStatus.SUCCESS, cRes.recordsProcessed(), 200, null);
                } catch (Exception ex) {
                    syncAuditLogger.complete(cLog, SyncStatus.FAILED, 0, extractStatus(ex), ex.getMessage());
                }
            }

            provider.setLastSyncAt(Instant.now());
            provider.setIntegrationStatus(provider.isSimulated() ? IntegrationStatus.SIMULATED : IntegrationStatus.ACTIVE);
            providerRepository.save(provider);
            return locResult.recordsProcessed();
        } catch (OcpiRateLimitException ex) {
            syncAuditLogger.complete(locLog, SyncStatus.RATE_LIMITED, 0, 429, ex.getMessage());
            provider.setIntegrationStatus(IntegrationStatus.DEGRADED);
            providerRepository.save(provider);
            throw ex;
        } catch (Exception ex) {
            syncAuditLogger.complete(locLog, SyncStatus.FAILED, 0, extractStatus(ex), ex.getMessage());
            provider.setIntegrationStatus(IntegrationStatus.DEGRADED);
            providerRepository.save(provider);
            throw ex;
        } finally {
            inFlightSyncs.remove(providerId);
        }
    }

    private int extractStatus(Exception ex) {
        return ex instanceof OcpiClientException oce ? oce.getHttpStatus() : 500;
    }
}
