package com.chargemate.ocpi.domain.entity;

import com.chargemate.ocpi.domain.enums.DataSourceType;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "charging_stations",
        uniqueConstraints = @UniqueConstraint(name = "charging_stations_provider_location_uidx", columnNames = {"provider_id", "ocpi_location_id"}))
public class ChargingStationEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "provider_id", nullable = false)
    private ChargingProviderEntity provider;

    @Column(name = "ocpi_location_id", nullable = false)
    private String ocpiLocationId;

    @Column(name = "legacy_station_id")
    private String legacyStationId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String address = "";

    @Column(nullable = false)
    private String city = "";

    @Column(name = "postal_code")
    private String postalCode;

    private String state;

    @Column(name = "country_code", nullable = false, length = 3)
    private String countryCode = "IN";

    @Column(nullable = false, precision = 9, scale = 6)
    private BigDecimal latitude;

    @Column(nullable = false, precision = 9, scale = 6)
    private BigDecimal longitude;

    @Column(name = "opening_times_json", columnDefinition = "text")
    private String openingTimesJson;

    @Column(name = "time_zone")
    private String timeZone;

    @Column(name = "publish_allowed", nullable = false)
    private boolean publishAllowed = true;

    @Enumerated(EnumType.STRING)
    @Column(name = "data_source", nullable = false)
    private DataSourceType dataSource = DataSourceType.OCPI_CPO;

    @Column(name = "last_updated", nullable = false)
    private Instant lastUpdated;

    @Column(name = "synced_at", nullable = false)
    private Instant syncedAt = Instant.now();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        if (syncedAt == null) syncedAt = now;
        if (lastUpdated == null) lastUpdated = now;
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public ChargingProviderEntity getProvider() { return provider; }
    public void setProvider(ChargingProviderEntity provider) { this.provider = provider; }

    public String getOcpiLocationId() { return ocpiLocationId; }
    public void setOcpiLocationId(String ocpiLocationId) { this.ocpiLocationId = ocpiLocationId; }

    public String getLegacyStationId() { return legacyStationId; }
    public void setLegacyStationId(String legacyStationId) { this.legacyStationId = legacyStationId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getPostalCode() { return postalCode; }
    public void setPostalCode(String postalCode) { this.postalCode = postalCode; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getCountryCode() { return countryCode; }
    public void setCountryCode(String countryCode) { this.countryCode = countryCode; }

    public BigDecimal getLatitude() { return latitude; }
    public void setLatitude(BigDecimal latitude) { this.latitude = latitude; }

    public BigDecimal getLongitude() { return longitude; }
    public void setLongitude(BigDecimal longitude) { this.longitude = longitude; }

    public String getOpeningTimesJson() { return openingTimesJson; }
    public void setOpeningTimesJson(String openingTimesJson) { this.openingTimesJson = openingTimesJson; }

    public boolean isPublishAllowed() { return publishAllowed; }
    public void setPublishAllowed(boolean publishAllowed) { this.publishAllowed = publishAllowed; }

    public DataSourceType getDataSource() { return dataSource; }
    public void setDataSource(DataSourceType dataSource) { this.dataSource = dataSource; }

    public String getTimeZone() { return timeZone; }
    public void setTimeZone(String timeZone) { this.timeZone = timeZone; }

    public Instant getLastUpdated() { return lastUpdated; }
    public void setLastUpdated(Instant lastUpdated) { this.lastUpdated = lastUpdated; }

    public Instant getSyncedAt() { return syncedAt; }
    public void setSyncedAt(Instant syncedAt) { this.syncedAt = syncedAt; }

    public Instant getCreatedAt() { return createdAt; }
}
