package com.chargemate.ocpi.repository;

import com.chargemate.ocpi.domain.entity.ChargingStationEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ChargingStationRepository extends JpaRepository<ChargingStationEntity, UUID> {
    Optional<ChargingStationEntity> findByProviderIdAndOcpiLocationId(UUID providerId, String ocpiLocationId);
    Optional<ChargingStationEntity> findFirstByLegacyStationId(String legacyStationId);
    List<ChargingStationEntity> findByProviderId(UUID providerId);

    @Query("""
        select s from ChargingStationEntity s
        join fetch s.provider p
        where s.publishAllowed = true
          and p.integrationStatus in (com.chargemate.ocpi.domain.enums.IntegrationStatus.ACTIVE,
              com.chargemate.ocpi.domain.enums.IntegrationStatus.DEGRADED,
              com.chargemate.ocpi.domain.enums.IntegrationStatus.SIMULATED)
          and s.latitude between :minLat and :maxLat
          and s.longitude between :minLng and :maxLng
        """)
    List<ChargingStationEntity> findPublishedInBoundingBox(
            @Param("minLat") BigDecimal minLat,
            @Param("maxLat") BigDecimal maxLat,
            @Param("minLng") BigDecimal minLng,
            @Param("maxLng") BigDecimal maxLng
    );

    @Query("""
        select s from ChargingStationEntity s
        join fetch s.provider p
        where s.publishAllowed = true
          and p.integrationStatus in (com.chargemate.ocpi.domain.enums.IntegrationStatus.ACTIVE,
              com.chargemate.ocpi.domain.enums.IntegrationStatus.DEGRADED,
              com.chargemate.ocpi.domain.enums.IntegrationStatus.SIMULATED)
        """)
    List<ChargingStationEntity> findAllPublishedWithProvider();
}
