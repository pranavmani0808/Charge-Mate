package com.chargemate.ocpi.ocpi.service;

import com.chargemate.ocpi.domain.entity.ChargingEvseEntity;
import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.entity.ChargingSessionEntity;
import com.chargemate.ocpi.domain.enums.DataSourceType;
import com.chargemate.ocpi.ocpi.dto.OcpiSessionDto;
import com.chargemate.ocpi.repository.ChargingEvseRepository;
import com.chargemate.ocpi.repository.ChargingSessionRepository;
import com.chargemate.ocpi.repository.ChargingStationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Phase B.5: Persists OCPI 2.2.1 Sessions for verified utilization metrics and ML demand forecasting.
 */
@Service
public class OcpiSessionService {

    private final ChargingSessionRepository sessionRepository;
    private final ChargingStationRepository stationRepository;
    private final ChargingEvseRepository evseRepository;

    public OcpiSessionService(
            ChargingSessionRepository sessionRepository,
            ChargingStationRepository stationRepository,
            ChargingEvseRepository evseRepository
    ) {
        this.sessionRepository = sessionRepository;
        this.stationRepository = stationRepository;
        this.evseRepository = evseRepository;
    }

    @Transactional
    public int persistSessions(ChargingProviderEntity provider, List<OcpiSessionDto> sessions, DataSourceType dataSource) {
        if (sessions == null || sessions.isEmpty()) {
            return 0;
        }
        int processed = 0;
        for (OcpiSessionDto dto : sessions) {
            if (dto.id() == null || dto.startDateTime() == null) continue;

            ChargingSessionEntity entity = sessionRepository
                    .findByProviderIdAndOcpiSessionId(provider.getId(), dto.id())
                    .orElseGet(() -> {
                        ChargingSessionEntity s = new ChargingSessionEntity();
                        s.setProvider(provider);
                        s.setOcpiSessionId(dto.id());
                        return s;
                    });

            ChargingEvseEntity evse = resolveEvse(provider, dto.locationId(), dto.evseUid());
            entity.setEvse(evse);
            entity.setStartDateTime(dto.startDateTime());
            entity.setEndDateTime(dto.endDateTime());
            entity.setKwh(dto.kwh() != null ? dto.kwh() : BigDecimal.ZERO);
            entity.setCurrency(dto.currency());
            entity.setTotalCostExclVat(dto.totalCost() != null ? dto.totalCost().exclVat() : null);
            entity.setSessionStatus(dto.status() != null ? dto.status().toUpperCase() : "PENDING");
            entity.setDataSource(dataSource);
            entity.setLastUpdated(dto.lastUpdated() != null ? dto.lastUpdated() : Instant.now());

            sessionRepository.save(entity);
            processed++;
        }
        return processed;
    }

    private ChargingEvseEntity resolveEvse(ChargingProviderEntity provider, String locationId, String evseUid) {
        if (locationId == null || evseUid == null) return null;
        return stationRepository.findByProviderIdAndOcpiLocationId(provider.getId(), locationId)
                .flatMap(station -> evseRepository.findByStationIdAndOcpiEvseUid(station.getId(), evseUid))
                .orElse(null);
    }
}
