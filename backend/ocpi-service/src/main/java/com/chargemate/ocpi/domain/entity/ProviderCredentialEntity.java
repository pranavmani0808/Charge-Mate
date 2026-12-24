package com.chargemate.ocpi.domain.entity;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "provider_credentials")
public class ProviderCredentialEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "provider_id", nullable = false, unique = true)
    private ChargingProviderEntity provider;

    @Column(name = "encrypted_token_a", columnDefinition = "text")
    private String encryptedTokenA;

    @Column(name = "encrypted_token_b", columnDefinition = "text")
    private String encryptedTokenB;

    @Column(name = "encrypted_token_c", columnDefinition = "text")
    private String encryptedTokenC;

    @Column(name = "token_c_hash")
    private String tokenCHash;

    @Column(name = "endpoints_json", nullable = false, columnDefinition = "text")
    private String endpointsJson = "{}";

    @Column(name = "credential_status", nullable = false)
    private String credentialStatus = "UNREGISTERED";

    @Column(name = "rotated_at")
    private Instant rotatedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public ChargingProviderEntity getProvider() { return provider; }
    public void setProvider(ChargingProviderEntity provider) { this.provider = provider; }

    public String getEncryptedTokenA() { return encryptedTokenA; }
    public void setEncryptedTokenA(String encryptedTokenA) { this.encryptedTokenA = encryptedTokenA; }

    public String getEncryptedTokenB() { return encryptedTokenB; }
    public void setEncryptedTokenB(String encryptedTokenB) { this.encryptedTokenB = encryptedTokenB; }

    public String getEncryptedTokenC() { return encryptedTokenC; }
    public void setEncryptedTokenC(String encryptedTokenC) { this.encryptedTokenC = encryptedTokenC; }

    public String getTokenCHash() { return tokenCHash; }
    public void setTokenCHash(String tokenCHash) { this.tokenCHash = tokenCHash; }

    public String getEndpointsJson() { return endpointsJson; }
    public void setEndpointsJson(String endpointsJson) { this.endpointsJson = endpointsJson; }

    public String getCredentialStatus() { return credentialStatus; }
    public void setCredentialStatus(String credentialStatus) { this.credentialStatus = credentialStatus; }

    public Instant getRotatedAt() { return rotatedAt; }
    public void setRotatedAt(Instant rotatedAt) { this.rotatedAt = rotatedAt; }

    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
