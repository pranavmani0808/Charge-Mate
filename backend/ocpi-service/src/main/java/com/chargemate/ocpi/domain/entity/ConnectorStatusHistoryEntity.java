package com.chargemate.ocpi.domain.entity;

import com.chargemate.ocpi.domain.enums.DataSourceType;
import com.chargemate.ocpi.domain.enums.EvseStatus;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "connector_status_history")
public class ConnectorStatusHistoryEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "evse_id", nullable = false)
    private ChargingEvseEntity evse;

    @Enumerated(EnumType.STRING)
    @Column(name = "previous_status", nullable = false)
    private EvseStatus previousStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "current_status", nullable = false)
    private EvseStatus currentStatus;

    @Column(name = "ocpi_raw_status")
    private String ocpiRawStatus;

    @Column(name = "recorded_at", nullable = false)
    private Instant recordedAt = Instant.now();

    @Column(name = "source_updated_at")
    private Instant sourceUpdatedAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "data_source", nullable = false)
    private DataSourceType dataSource = DataSourceType.OCPI_CPO;

    @PrePersist
    void onCreate() {
        if (recordedAt == null) recordedAt = Instant.now();
    }

    public Long getId() { return id; }
    public ChargingEvseEntity getEvse() { return evse; }
    public void setEvse(ChargingEvseEntity evse) { this.evse = evse; }

    public EvseStatus getPreviousStatus() { return previousStatus; }
    public void setPreviousStatus(EvseStatus previousStatus) { this.previousStatus = previousStatus; }

    public EvseStatus getCurrentStatus() { return currentStatus; }
    public void setCurrentStatus(EvseStatus currentStatus) { this.currentStatus = currentStatus; }

    public String getOcpiRawStatus() { return ocpiRawStatus; }
    public void setOcpiRawStatus(String ocpiRawStatus) { this.ocpiRawStatus = ocpiRawStatus; }

    public Instant getRecordedAt() { return recordedAt; }
    public void setRecordedAt(Instant recordedAt) { this.recordedAt = recordedAt; }

    public Instant getSourceUpdatedAt() { return sourceUpdatedAt; }
    public void setSourceUpdatedAt(Instant sourceUpdatedAt) { this.sourceUpdatedAt = sourceUpdatedAt; }

    public DataSourceType getDataSource() { return dataSource; }
    public void setDataSource(DataSourceType dataSource) { this.dataSource = dataSource; }
}
