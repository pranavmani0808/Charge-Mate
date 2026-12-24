package com.chargemate.ocpi.ocpi.service;

import com.chargemate.ocpi.domain.entity.ChargingEvseEntity;
import com.chargemate.ocpi.domain.entity.ChargingStationEntity;
import com.chargemate.ocpi.domain.entity.ConnectorStatusHistoryEntity;
import com.chargemate.ocpi.domain.enums.DataSourceType;
import com.chargemate.ocpi.domain.enums.EvseStatus;
import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.Evse;
import com.chargemate.ocpi.repository.ChargingEvseRepository;
import com.chargemate.ocpi.repository.ConnectorStatusHistoryRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Authoritative EVSE persistence & status-transition historian.
 * Every status transition is appended to connector_status_history for future ML prediction models.
 */
@Service
public class OcpiEvseService {

    private final ChargingEvseRepository evseRepository;
    private final ConnectorStatusHistoryRepository historyRepository;
    private final OcpiConnectorService connectorService;
    private final ObjectMapper objectMapper;

    public OcpiEvseService(
            ChargingEvseRepository evseRepository,
            ConnectorStatusHistoryRepository historyRepository,
            OcpiConnectorService connectorService,
            ObjectMapper objectMapper
    ) {
        this.evseRepository = evseRepository;
        this.historyRepository = historyRepository;
        this.connectorService = connectorService;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public int syncEvses(ChargingStationEntity station, List<Evse> evses, DataSourceType dataSource) {
        if (evses == null) {
            return 0;
        }
        int processed = 0;
        Set<String> present = new HashSet<>();
        for (Evse evseDto : evses) {
            if (evseDto.uid() == null || evseDto.uid().isBlank()) continue;
            upsertSingleEvse(station, evseDto, dataSource, false);
            present.add(evseDto.uid());
            processed++;
        }
        // A Location carries its full EVSE list, so one that is no longer in it is gone
        for (ChargingEvseEntity existing : evseRepository.findByStationId(station.getId())) {
            if (!present.contains(existing.getOcpiEvseUid()) && !"REMOVED".equals(existing.getOcpiRawStatus())) {
                recordStatus(existing, "REMOVED", Instant.now(), dataSource);
            }
        }
        return processed;
    }

    /**
     * @param partial true for an OCPI PATCH, where a missing field means "unchanged"
     */
    @Transactional
    public ChargingEvseEntity upsertSingleEvse(
            ChargingStationEntity station, Evse evseDto, DataSourceType dataSource, boolean partial) {
        ChargingEvseEntity entity = evseRepository
                .findByStationIdAndOcpiEvseUid(station.getId(), evseDto.uid())
                .orElse(null);
        if (entity == null && partial) {
            throw new EntityNotFoundException("EVSE not known: " + evseDto.uid());
        }

        boolean isNew = entity == null;
        if (isNew) {
            entity = new ChargingEvseEntity();
            entity.setStation(station);
            entity.setOcpiEvseUid(evseDto.uid());
        } else if (evseDto.lastUpdated() != null && entity.getLastUpdated() != null
                && evseDto.lastUpdated().isBefore(entity.getLastUpdated())) {
            // A poll that started before a push arrived must not undo the push
            return entity;
        }

        if (!partial || evseDto.evseId() != null) entity.setEvseId(evseDto.evseId());
        if (!partial || evseDto.physicalReference() != null) entity.setPhysicalReference(evseDto.physicalReference());
        if (!partial || evseDto.floorLevel() != null) entity.setFloorLevel(evseDto.floorLevel());
        if (!partial || evseDto.capabilities() != null) {
            entity.setCapabilities(evseDto.capabilities() != null
                    ? objectMapper.writeValueAsString(evseDto.capabilities()) : "[]");
        }

        // Without a partner timestamp, keep the known one: inventing "now" could block their next real update
        Instant sourceUpdated = evseDto.lastUpdated() != null ? evseDto.lastUpdated()
                : isNew ? Instant.now() : entity.getLastUpdated();
        String rawStatus = evseDto.status() != null ? evseDto.status()
                : partial ? entity.getOcpiRawStatus() : "UNKNOWN";
        ChargingEvseEntity saved = recordStatus(entity, rawStatus, sourceUpdated, dataSource);
        connectorService.syncConnectors(saved, evseDto.connectors());
        return saved;
    }

    /** The partner updated something below this EVSE, such as a connector. */
    @Transactional
    public void touch(ChargingEvseEntity evse, Instant lastUpdated) {
        if (lastUpdated != null && lastUpdated.isAfter(evse.getLastUpdated())) {
            evse.setLastUpdated(lastUpdated);
        }
        evseRepository.save(evse);
    }

    private ChargingEvseEntity recordStatus(
            ChargingEvseEntity entity, String rawStatus, Instant sourceUpdated, DataSourceType dataSource) {
        boolean isNew = entity.getId() == null;
        EvseStatus previousStatus = isNew ? EvseStatus.UNKNOWN : entity.getEvseStatus();
        EvseStatus mappedStatus = EvseStatus.fromOcpiStatus(rawStatus);

        entity.setEvseStatus(mappedStatus);
        entity.setOcpiRawStatus(rawStatus);
        entity.setLastUpdated(sourceUpdated);
        entity.setSyncedAt(Instant.now());
        ChargingEvseEntity saved = evseRepository.save(entity);

        if (isNew || previousStatus != mappedStatus) {
            ConnectorStatusHistoryEntity history = new ConnectorStatusHistoryEntity();
            history.setEvse(saved);
            history.setPreviousStatus(previousStatus);
            history.setCurrentStatus(mappedStatus);
            history.setOcpiRawStatus(rawStatus);
            history.setSourceUpdatedAt(sourceUpdated);
            history.setDataSource(dataSource);
            history.setRecordedAt(Instant.now());
            historyRepository.save(history);
        }
        return saved;
    }
}
