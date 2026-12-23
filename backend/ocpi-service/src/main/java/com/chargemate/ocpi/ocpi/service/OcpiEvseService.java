package com.chargemate.ocpi.ocpi.service;

import com.chargemate.ocpi.domain.entity.ChargingEvseEntity;
import com.chargemate.ocpi.domain.entity.ChargingStationEntity;
import com.chargemate.ocpi.domain.entity.ConnectorStatusHistoryEntity;
import com.chargemate.ocpi.domain.enums.DataSourceType;
import com.chargemate.ocpi.domain.enums.EvseStatus;
import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.Evse;
import com.chargemate.ocpi.repository.ChargingEvseRepository;
import com.chargemate.ocpi.repository.ConnectorStatusHistoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.List;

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
        if (evses == null || evses.isEmpty()) {
            return 0;
        }
        int processed = 0;
        for (Evse evseDto : evses) {
            upsertSingleEvse(station, evseDto, dataSource);
            processed++;
        }
        return processed;
    }

    @Transactional
    public ChargingEvseEntity upsertSingleEvse(ChargingStationEntity station, Evse evseDto, DataSourceType dataSource) {
        String rawStatus = evseDto.status() != null ? evseDto.status() : "UNKNOWN";
        EvseStatus mappedStatus = EvseStatus.fromOcpiStatus(rawStatus);
        Instant sourceUpdated = evseDto.lastUpdated() != null ? evseDto.lastUpdated() : Instant.now();

        ChargingEvseEntity existing = evseRepository
                .findByStationIdAndOcpiEvseUid(station.getId(), evseDto.uid())
                .orElse(null);

        EvseStatus previousStatus = existing != null ? existing.getEvseStatus() : EvseStatus.UNKNOWN;
        boolean isNewOrChanged = existing == null || existing.getEvseStatus() != mappedStatus;

        ChargingEvseEntity entity = existing != null ? existing : new ChargingEvseEntity();
        entity.setStation(station);
        entity.setOcpiEvseUid(evseDto.uid());
        entity.setEvseId(evseDto.evseId());
        entity.setEvseStatus(mappedStatus);
        entity.setOcpiRawStatus(rawStatus);
        entity.setPhysicalReference(evseDto.physicalReference());
        entity.setFloorLevel(evseDto.floorLevel());
        entity.setLastUpdated(sourceUpdated);
        entity.setSyncedAt(Instant.now());
        try {
            entity.setCapabilities(evseDto.capabilities() != null
                    ? objectMapper.writeValueAsString(evseDto.capabilities())
                    : "[]");
        } catch (Exception e) {
            entity.setCapabilities("[]");
        }

        ChargingEvseEntity saved = evseRepository.save(entity);
        connectorService.syncConnectors(saved, evseDto.connectors());

        if (isNewOrChanged) {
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
