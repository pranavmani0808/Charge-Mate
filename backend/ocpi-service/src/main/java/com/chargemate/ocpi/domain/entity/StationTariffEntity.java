package com.chargemate.ocpi.domain.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "station_tariffs",
        uniqueConstraints = @UniqueConstraint(name = "station_tariffs_provider_tariff_uidx", columnNames = {"provider_id", "ocpi_tariff_id"}))
public class StationTariffEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "provider_id", nullable = false)
    private ChargingProviderEntity provider;

    @Column(name = "ocpi_tariff_id", nullable = false)
    private String ocpiTariffId;

    @Column(nullable = false, length = 3)
    private String currency = "INR";

    @Column(name = "energy_price_per_kwh", precision = 10, scale = 4)
    private BigDecimal energyPricePerKwh;

    @Column(name = "flat_fee", precision = 10, scale = 2)
    private BigDecimal flatFee;

    @Column(name = "parking_fee_per_hour", precision = 10, scale = 2)
    private BigDecimal parkingFeePerHour;

    @Column(name = "time_restrictions_summary")
    private String timeRestrictionsSummary;

    @Column(name = "tariff_json", nullable = false, columnDefinition = "text")
    private String tariffJson;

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

    public String getOcpiTariffId() { return ocpiTariffId; }
    public void setOcpiTariffId(String ocpiTariffId) { this.ocpiTariffId = ocpiTariffId; }

    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }

    public BigDecimal getEnergyPricePerKwh() { return energyPricePerKwh; }
    public void setEnergyPricePerKwh(BigDecimal energyPricePerKwh) { this.energyPricePerKwh = energyPricePerKwh; }

    public BigDecimal getFlatFee() { return flatFee; }
    public void setFlatFee(BigDecimal flatFee) { this.flatFee = flatFee; }

    public BigDecimal getParkingFeePerHour() { return parkingFeePerHour; }
    public void setParkingFeePerHour(BigDecimal parkingFeePerHour) { this.parkingFeePerHour = parkingFeePerHour; }

    public String getTimeRestrictionsSummary() { return timeRestrictionsSummary; }
    public void setTimeRestrictionsSummary(String timeRestrictionsSummary) { this.timeRestrictionsSummary = timeRestrictionsSummary; }

    public String getTariffJson() { return tariffJson; }
    public void setTariffJson(String tariffJson) { this.tariffJson = tariffJson; }

    public Instant getLastUpdated() { return lastUpdated; }
    public void setLastUpdated(Instant lastUpdated) { this.lastUpdated = lastUpdated; }

    public Instant getSyncedAt() { return syncedAt; }
    public void setSyncedAt(Instant syncedAt) { this.syncedAt = syncedAt; }

    public Instant getCreatedAt() { return createdAt; }
}
