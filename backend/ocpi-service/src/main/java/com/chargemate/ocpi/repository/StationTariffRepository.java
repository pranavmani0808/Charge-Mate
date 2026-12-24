package com.chargemate.ocpi.repository;

import com.chargemate.ocpi.domain.entity.StationTariffEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface StationTariffRepository extends JpaRepository<StationTariffEntity, UUID> {
    Optional<StationTariffEntity> findByProviderIdAndOcpiTariffId(UUID providerId, String ocpiTariffId);
    List<StationTariffEntity> findByProviderIdAndOcpiTariffIdIn(UUID providerId, List<String> ocpiTariffIds);
    List<StationTariffEntity> findByProviderId(UUID providerId);
}
