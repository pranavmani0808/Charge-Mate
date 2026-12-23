package com.chargemate.ocpi.repository;

import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.enums.IntegrationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ChargingProviderRepository extends JpaRepository<ChargingProviderEntity, UUID> {
    Optional<ChargingProviderEntity> findByCountryCodeAndPartyId(String countryCode, String partyId);
    List<ChargingProviderEntity> findByIntegrationStatusIn(List<IntegrationStatus> statuses);
    List<ChargingProviderEntity> findByIntegrationStatusNot(IntegrationStatus status);
}
