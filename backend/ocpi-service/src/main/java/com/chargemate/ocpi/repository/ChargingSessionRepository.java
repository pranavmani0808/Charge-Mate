package com.chargemate.ocpi.repository;

import com.chargemate.ocpi.domain.entity.ChargingSessionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ChargingSessionRepository extends JpaRepository<ChargingSessionEntity, UUID> {
    Optional<ChargingSessionEntity> findByProviderIdAndOcpiSessionId(UUID providerId, String ocpiSessionId);
}
