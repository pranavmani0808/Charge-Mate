package com.chargemate.ocpi.repository;

import com.chargemate.ocpi.domain.entity.ChargingEvseEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ChargingEvseRepository extends JpaRepository<ChargingEvseEntity, UUID> {
    Optional<ChargingEvseEntity> findByStationIdAndOcpiEvseUid(UUID stationId, String ocpiEvseUid);
    List<ChargingEvseEntity> findByStationId(UUID stationId);
    List<ChargingEvseEntity> findByStationIdIn(List<UUID> stationIds);
}
