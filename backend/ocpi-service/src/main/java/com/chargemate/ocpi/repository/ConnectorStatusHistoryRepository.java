package com.chargemate.ocpi.repository;

import com.chargemate.ocpi.domain.entity.ConnectorStatusHistoryEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ConnectorStatusHistoryRepository extends JpaRepository<ConnectorStatusHistoryEntity, Long> {
    List<ConnectorStatusHistoryEntity> findTop50ByEvseIdOrderByRecordedAtDesc(UUID evseId);
}
