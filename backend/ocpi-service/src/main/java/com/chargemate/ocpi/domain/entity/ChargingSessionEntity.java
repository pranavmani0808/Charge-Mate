package com.chargemate.ocpi.domain.entity;

import com.chargemate.ocpi.domain.enums.DataSourceType;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "charging_sessions",
        uniqueConstraints = @UniqueConstraint(name = "charging_sessions_provider_session_uidx", columnNames = {"provider_id", "ocpi_session_id"}))
public class ChargingSessionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "provider_id", nullable = false)
    private ChargingProviderEntity provider;

    @Column(name = "ocpi_session_id", nullable = false)
    private String ocpiSessionId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "evse_id")
    private ChargingEvseEntity evse;

    @Column(name = "start_date_time", nullable = false)
    private Instant startDateTime;

    @Column(name = "end_date_time")
    private Instant endDateTime;

    @Column(nullable = false, precision = 10, scale = 4)
    private BigDecimal kwh = BigDecimal.ZERO;

    private String currency;

    @Column(name = "total_cost_excl_vat", precision = 10, scale = 4)
    private BigDecimal totalCostExclVat;

    @Column(name = "session_status", nullable = false)
    private String sessionStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "data_source", nullable = false)
    private DataSourceType dataSource = DataSourceType.OCPI_CPO;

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

    public ChargingProviderEntity getProvider() { return provider; }
    public void setProvider(ChargingProviderEntity provider) { this.provider = provider; }

    public String getOcpiSessionId() { return ocpiSessionId; }
    public void setOcpiSessionId(String ocpiSessionId) { this.ocpiSessionId = ocpiSessionId; }

    public ChargingEvseEntity getEvse() { return evse; }
    public void setEvse(ChargingEvseEntity evse) { this.evse = evse; }

    public Instant getStartDateTime() { return startDateTime; }
    public void setStartDateTime(Instant startDateTime) { this.startDateTime = startDateTime; }

    public Instant getEndDateTime() { return endDateTime; }
    public void setEndDateTime(Instant endDateTime) { this.endDateTime = endDateTime; }

    public BigDecimal getKwh() { return kwh; }
    public void setKwh(BigDecimal kwh) { this.kwh = kwh; }

    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }

    public BigDecimal getTotalCostExclVat() { return totalCostExclVat; }
    public void setTotalCostExclVat(BigDecimal totalCostExclVat) { this.totalCostExclVat = totalCostExclVat; }

    public String getSessionStatus() { return sessionStatus; }
    public void setSessionStatus(String sessionStatus) { this.sessionStatus = sessionStatus; }

    public DataSourceType getDataSource() { return dataSource; }
    public void setDataSource(DataSourceType dataSource) { this.dataSource = dataSource; }

    public Instant getLastUpdated() { return lastUpdated; }
    public void setLastUpdated(Instant lastUpdated) { this.lastUpdated = lastUpdated; }

    public Instant getCreatedAt() { return createdAt; }
}
