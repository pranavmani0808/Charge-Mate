package com.chargemate.ocpi.domain.entity;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "charging_connectors",
        uniqueConstraints = @UniqueConstraint(name = "charging_connectors_evse_connector_uidx", columnNames = {"evse_id", "ocpi_connector_id"}))
public class ChargingConnectorEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "evse_id", nullable = false)
    private ChargingEvseEntity evse;

    @Column(name = "ocpi_connector_id", nullable = false)
    private String ocpiConnectorId;

    @Column(name = "connector_type", nullable = false)
    private String connectorType;

    @Column(nullable = false)
    private String format = "CABLE";

    @Column(name = "power_type", nullable = false)
    private String powerType;

    @Column(name = "max_voltage")
    private Integer maxVoltage;

    @Column(name = "max_amperage")
    private Integer maxAmperage;

    @Column(name = "max_electric_power")
    private Integer maxElectricPower;

    @Column(name = "tariff_id")
    private String tariffId;

    /** Every tariff id the partner lists, comma-separated; tariff_id keeps the first. */
    @Column(name = "tariff_ids", columnDefinition = "text")
    private String tariffIds;

    @Column(name = "terms_and_conditions_url")
    private String termsAndConditionsUrl;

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
    public void setId(UUID id) { this.id = id; }

    public ChargingEvseEntity getEvse() { return evse; }
    public void setEvse(ChargingEvseEntity evse) { this.evse = evse; }

    public String getOcpiConnectorId() { return ocpiConnectorId; }
    public void setOcpiConnectorId(String ocpiConnectorId) { this.ocpiConnectorId = ocpiConnectorId; }

    public String getConnectorType() { return connectorType; }
    public void setConnectorType(String connectorType) { this.connectorType = connectorType; }

    public String getFormat() { return format; }
    public void setFormat(String format) { this.format = format; }

    public String getPowerType() { return powerType; }
    public void setPowerType(String powerType) { this.powerType = powerType; }

    public Integer getMaxVoltage() { return maxVoltage; }
    public void setMaxVoltage(Integer maxVoltage) { this.maxVoltage = maxVoltage; }

    public Integer getMaxAmperage() { return maxAmperage; }
    public void setMaxAmperage(Integer maxAmperage) { this.maxAmperage = maxAmperage; }

    public Integer getMaxElectricPower() { return maxElectricPower; }
    public void setMaxElectricPower(Integer maxElectricPower) { this.maxElectricPower = maxElectricPower; }

    public String getTariffId() { return tariffId; }
    public void setTariffId(String tariffId) { this.tariffId = tariffId; }

    public java.util.List<String> getAllTariffIds() {
        if (tariffIds != null) return tariffIds.isBlank() ? java.util.List.of() : java.util.List.of(tariffIds.split(","));
        return tariffId != null ? java.util.List.of(tariffId) : java.util.List.of();
    }
    public void setAllTariffIds(java.util.List<String> ids) {
        this.tariffIds = ids == null ? "" : String.join(",", ids);
        this.tariffId = ids == null || ids.isEmpty() ? null : ids.getFirst();
    }

    public String getTermsAndConditionsUrl() { return termsAndConditionsUrl; }
    public void setTermsAndConditionsUrl(String termsAndConditionsUrl) { this.termsAndConditionsUrl = termsAndConditionsUrl; }

    public Instant getLastUpdated() { return lastUpdated; }
    public void setLastUpdated(Instant lastUpdated) { this.lastUpdated = lastUpdated; }

    public Instant getCreatedAt() { return createdAt; }
}
