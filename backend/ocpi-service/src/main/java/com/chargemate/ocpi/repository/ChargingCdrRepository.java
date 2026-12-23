package com.chargemate.ocpi.repository;

import com.chargemate.ocpi.domain.entity.ChargingCdrEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ChargingCdrRepository extends JpaRepository<ChargingCdrEntity, UUID> {
    Optional<ChargingCdrEntity> findByProviderIdAndOcpiCdrId(UUID providerId, String ocpiCdrId);
}
