package com.chargemate.ocpi.domain.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "charging_cdrs",
        uniqueConstraints = @UniqueConstraint(name = "charging_cdrs_provider_cdr_uidx", columnNames = {"provider_id", "ocpi_cdr_id"}))
public class ChargingCdrEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "provider_id", nullable = false)
    private ChargingProviderEntity provider;

    @Column(name = "ocpi_cdr_id", nullable = false)
    private String ocpiCdrId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "evse_id")
    private ChargingEvseEntity evse;

    @Column(name = "start_date_time", nullable = false)
    private Instant startDateTime;

    @Column(name = "end_date_time", nullable = false)
    private Instant endDateTime;

    @Column(name = "total_energy_kwh", nullable = false, precision = 10, scale = 4)
    private BigDecimal totalEnergyKwh = BigDecimal.ZERO;

    @Column(name = "total_time_hours", nullable = false, precision = 10, scale = 4)
    private BigDecimal totalTimeHours = BigDecimal.ZERO;

    @Column(name = "total_parking_time_hours", precision = 10, scale = 4)
    private BigDecimal totalParkingTimeHours;

    @Column(nullable = false)
    private String currency = "INR";

    @Column(name = "total_cost_incl_vat", nullable = false, precision = 10, scale = 4)
    private BigDecimal totalCostInclVat = BigDecimal.ZERO;

    @Column(name = "cdr_json", nullable = false, columnDefinition = "text")
    private String cdrJson = "{}";

    @Column(name = "last_updated", nullable = false)
    private Instant lastUpdated;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        if (lastUpdated == null) lastUpdated = now;
    }

    public UUID getId() { return id; }
    public ChargingProviderEntity getProvider() { return provider; }
    public void setProvider(ChargingProviderEntity provider) { this.provider = provider; }

    public String getOcpiCdrId() { return ocpiCdrId; }
    public void setOcpiCdrId(String ocpiCdrId) { this.ocpiCdrId = ocpiCdrId; }

    public ChargingEvseEntity getEvse() { return evse; }
    public void setEvse(ChargingEvseEntity evse) { this.evse = evse; }

    public Instant getStartDateTime() { return startDateTime; }
    public void setStartDateTime(Instant startDateTime) { this.startDateTime = startDateTime; }

    public Instant getEndDateTime() { return endDateTime; }
    public void setEndDateTime(Instant endDateTime) { this.endDateTime = endDateTime; }

    public BigDecimal getTotalEnergyKwh() { return totalEnergyKwh; }
    public void setTotalEnergyKwh(BigDecimal totalEnergyKwh) { this.totalEnergyKwh = totalEnergyKwh; }

    public BigDecimal getTotalTimeHours() { return totalTimeHours; }
    public void setTotalTimeHours(BigDecimal totalTimeHours) { this.totalTimeHours = totalTimeHours; }

    public BigDecimal getTotalParkingTimeHours() { return totalParkingTimeHours; }
    public void setTotalParkingTimeHours(BigDecimal totalParkingTimeHours) { this.totalParkingTimeHours = totalParkingTimeHours; }

    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }

    public BigDecimal getTotalCostInclVat() { return totalCostInclVat; }
    public void setTotalCostInclVat(BigDecimal totalCostInclVat) { this.totalCostInclVat = totalCostInclVat; }

    public String getCdrJson() { return cdrJson; }
    public void setCdrJson(String cdrJson) { this.cdrJson = cdrJson; }

    public Instant getLastUpdated() { return lastUpdated; }
    public void setLastUpdated(Instant lastUpdated) { this.lastUpdated = lastUpdated; }
}
