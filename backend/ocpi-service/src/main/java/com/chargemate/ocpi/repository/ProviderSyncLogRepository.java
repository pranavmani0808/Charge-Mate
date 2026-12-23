package com.chargemate.ocpi.repository;

import com.chargemate.ocpi.domain.entity.ProviderSyncLogEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ProviderSyncLogRepository extends JpaRepository<ProviderSyncLogEntity, Long> {
    List<ProviderSyncLogEntity> findTop20ByProviderIdOrderByStartedAtDesc(UUID providerId);
}
