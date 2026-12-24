package com.chargemate.ocpi.domain.entity;

import com.chargemate.ocpi.domain.enums.IntegrationStatus;
import com.chargemate.ocpi.domain.enums.ProviderAdapterType;
import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "charging_providers",
        uniqueConstraints = @UniqueConstraint(name = "charging_providers_country_party_uidx", columnNames = {"country_code", "party_id"}))
public class ChargingProviderEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "provider_name", nullable = false)
    private String providerName;

    @Enumerated(EnumType.STRING)
    @Column(name = "adapter_type", nullable = false)
    private ProviderAdapterType adapterType = ProviderAdapterType.OCPI_2_2_1;

    @Column(name = "country_code", nullable = false, length = 2)
    private String countryCode;

    @Column(name = "party_id", nullable = false, length = 3)
    private String partyId;

    @Column(name = "base_url", nullable = false)
    private String baseUrl;

    @Column(name = "versions_url")
    private String versionsUrl;

    @Column(name = "ocpi_version", nullable = false)
    private String ocpiVersion = "2.2.1";

    @Enumerated(EnumType.STRING)
    @Column(name = "integration_status", nullable = false)
    private IntegrationStatus integrationStatus = IntegrationStatus.PENDING;

    @Column(name = "sync_interval_seconds", nullable = false)
    private int syncIntervalSeconds = 240;

    @Column(name = "rate_limit_rpm", nullable = false)
    private int rateLimitRpm = 60;

    @Column(name = "is_simulated", nullable = false)
    private boolean simulated = false;

    @Column(name = "supports_tariffs", nullable = false)
    private boolean supportsTariffs = false;

    @Column(name = "supports_sessions", nullable = false)
    private boolean supportsSessions = false;

    @Column(name = "supports_cdrs", nullable = false)
    private boolean supportsCdrs = false;

    @Column(name = "last_sync_at")
    private Instant lastSyncAt;

    @Column(name = "last_full_sync_at")
    private Instant lastFullSyncAt;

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

    public String getProviderName() { return providerName; }
    public void setProviderName(String providerName) { this.providerName = providerName; }

    public ProviderAdapterType getAdapterType() { return adapterType; }
    public void setAdapterType(ProviderAdapterType adapterType) { this.adapterType = adapterType; }

    public String getCountryCode() { return countryCode; }
    public void setCountryCode(String countryCode) { this.countryCode = countryCode; }

    public String getPartyId() { return partyId; }
    public void setPartyId(String partyId) { this.partyId = partyId; }

    public String getBaseUrl() { return baseUrl; }
    public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }

    public String getVersionsUrl() { return versionsUrl; }
    public void setVersionsUrl(String versionsUrl) { this.versionsUrl = versionsUrl; }

    public String getOcpiVersion() { return ocpiVersion; }
    public void setOcpiVersion(String ocpiVersion) { this.ocpiVersion = ocpiVersion; }

    public IntegrationStatus getIntegrationStatus() { return integrationStatus; }
    public void setIntegrationStatus(IntegrationStatus integrationStatus) { this.integrationStatus = integrationStatus; }

    public int getSyncIntervalSeconds() { return syncIntervalSeconds; }
    public void setSyncIntervalSeconds(int syncIntervalSeconds) { this.syncIntervalSeconds = syncIntervalSeconds; }

    public int getRateLimitRpm() { return rateLimitRpm; }
    public void setRateLimitRpm(int rateLimitRpm) { this.rateLimitRpm = rateLimitRpm; }

    public boolean isSimulated() { return simulated; }
    public void setSimulated(boolean simulated) { this.simulated = simulated; }

    public boolean isSupportsTariffs() { return supportsTariffs; }
    public void setSupportsTariffs(boolean supportsTariffs) { this.supportsTariffs = supportsTariffs; }

    public boolean isSupportsSessions() { return supportsSessions; }
    public void setSupportsSessions(boolean supportsSessions) { this.supportsSessions = supportsSessions; }

    public boolean isSupportsCdrs() { return supportsCdrs; }
    public void setSupportsCdrs(boolean supportsCdrs) { this.supportsCdrs = supportsCdrs; }

    public Instant getLastFullSyncAt() { return lastFullSyncAt; }
    public void setLastFullSyncAt(Instant lastFullSyncAt) { this.lastFullSyncAt = lastFullSyncAt; }

    public Instant getLastSyncAt() { return lastSyncAt; }
    public void setLastSyncAt(Instant lastSyncAt) { this.lastSyncAt = lastSyncAt; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
