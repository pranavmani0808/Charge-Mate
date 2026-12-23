package com.chargemate.ocpi.domain.entity;

import com.chargemate.ocpi.domain.enums.EvseStatus;
import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "charging_evse",
        uniqueConstraints = @UniqueConstraint(name = "charging_evse_station_uid_uidx", columnNames = {"station_id", "ocpi_evse_uid"}))
public class ChargingEvseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "station_id", nullable = false)
    private ChargingStationEntity station;

    @Column(name = "ocpi_evse_uid", nullable = false)
    private String ocpiEvseUid;

    @Column(name = "evse_id")
    private String evseId;

    @Enumerated(EnumType.STRING)
    @Column(name = "evse_status", nullable = false)
    private EvseStatus evseStatus = EvseStatus.UNKNOWN;

    @Column(name = "ocpi_raw_status", nullable = false)
    private String ocpiRawStatus = "UNKNOWN";

    @Column(nullable = false, columnDefinition = "text")
    private String capabilities = "[]";

    @Column(name = "physical_reference")
    private String physicalReference;

    @Column(name = "floor_level")
    private String floorLevel;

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

    public ChargingStationEntity getStation() { return station; }
    public void setStation(ChargingStationEntity station) { this.station = station; }

    public String getOcpiEvseUid() { return ocpiEvseUid; }
    public void setOcpiEvseUid(String ocpiEvseUid) { this.ocpiEvseUid = ocpiEvseUid; }

    public String getEvseId() { return evseId; }
    public void setEvseId(String evseId) { this.evseId = evseId; }

    public EvseStatus getEvseStatus() { return evseStatus; }
    public void setEvseStatus(EvseStatus evseStatus) { this.evseStatus = evseStatus; }

    public String getOcpiRawStatus() { return ocpiRawStatus; }
    public void setOcpiRawStatus(String ocpiRawStatus) { this.ocpiRawStatus = ocpiRawStatus; }

    public String getCapabilities() { return capabilities; }
    public void setCapabilities(String capabilities) { this.capabilities = capabilities; }

    public String getPhysicalReference() { return physicalReference; }
    public void setPhysicalReference(String physicalReference) { this.physicalReference = physicalReference; }

    public String getFloorLevel() { return floorLevel; }
    public void setFloorLevel(String floorLevel) { this.floorLevel = floorLevel; }

    public Instant getLastUpdated() { return lastUpdated; }
    public void setLastUpdated(Instant lastUpdated) { this.lastUpdated = lastUpdated; }

    public Instant getSyncedAt() { return syncedAt; }
    public void setSyncedAt(Instant syncedAt) { this.syncedAt = syncedAt; }

    public Instant getCreatedAt() { return createdAt; }
}
