package com.chargemate.ocpi.repository;

import com.chargemate.ocpi.domain.entity.ProviderCredentialEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ProviderCredentialRepository extends JpaRepository<ProviderCredentialEntity, UUID> {
    Optional<ProviderCredentialEntity> findByProviderId(UUID providerId);
}
