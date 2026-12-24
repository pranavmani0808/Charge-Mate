package com.chargemate.ocpi.ocpi.service;

import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.entity.ProviderSyncLogEntity;
import com.chargemate.ocpi.domain.enums.SyncStatus;
import com.chargemate.ocpi.domain.enums.SyncType;
import com.chargemate.ocpi.repository.ProviderSyncLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class SyncAuditLogger {

    private final ProviderSyncLogRepository syncLogRepository;

    public SyncAuditLogger(ProviderSyncLogRepository syncLogRepository) {
        this.syncLogRepository = syncLogRepository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public ProviderSyncLogEntity start(ChargingProviderEntity provider, SyncType type) {
        ProviderSyncLogEntity log = new ProviderSyncLogEntity();
        log.setProvider(provider);
        log.setSyncType(type);
        log.setSyncStatus(SyncStatus.STARTED);
        log.setStartedAt(Instant.now());
        return syncLogRepository.save(log);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void complete(ProviderSyncLogEntity entry, SyncStatus status, int recordsProcessed, Integer httpStatus, String errorMessage) {
        entry.setSyncStatus(status);
        entry.setRecordsProcessed(recordsProcessed);
        entry.setHttpStatus(httpStatus);
        entry.setErrorMessage(errorMessage);
        entry.setCompletedAt(Instant.now());
        syncLogRepository.save(entry);
    }
}
