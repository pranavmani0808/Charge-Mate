package com.chargemate.ocpi.repository;

import com.chargemate.ocpi.domain.entity.ChargingConnectorEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ChargingConnectorRepository extends JpaRepository<ChargingConnectorEntity, UUID> {
    Optional<ChargingConnectorEntity> findByEvseIdAndOcpiConnectorId(UUID evseId, String ocpiConnectorId);
    List<ChargingConnectorEntity> findByEvseId(UUID evseId);
    List<ChargingConnectorEntity> findByEvseIdIn(List<UUID> evseIds);
    List<ChargingConnectorEntity> findByEvseStationId(UUID stationId);
}
