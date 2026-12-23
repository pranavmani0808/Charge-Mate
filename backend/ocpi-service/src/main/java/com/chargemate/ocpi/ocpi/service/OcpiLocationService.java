package com.chargemate.ocpi.ocpi.service;

import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.entity.ChargingStationEntity;
import com.chargemate.ocpi.domain.enums.DataSourceType;
import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.Location;
import com.chargemate.ocpi.repository.ChargingStationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Phase A.3: OCPI Locations persistence and incremental last_updated synchronization.
 */
@Service
public class OcpiLocationService {

    private final ChargingStationRepository stationRepository;
    private final OcpiEvseService evseService;
    private final ObjectMapper objectMapper;

    public OcpiLocationService(
            ChargingStationRepository stationRepository,
            OcpiEvseService evseService,
            ObjectMapper objectMapper
    ) {
        this.stationRepository = stationRepository;
        this.evseService = evseService;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public int persistLocations(ChargingProviderEntity provider, List<Location> locations, DataSourceType dataSource) {
        if (locations == null || locations.isEmpty()) {
            return 0;
        }
        int processed = 0;
        for (Location loc : locations) {
            upsertLocation(provider, loc, dataSource);
            processed++;
        }
        return processed;
    }

    @Transactional
    public ChargingStationEntity upsertLocation(ChargingProviderEntity provider, Location loc, DataSourceType dataSource) {
        if (loc.id() == null || loc.coordinates() == null) {
            throw new IllegalArgumentException("OCPI Location missing id or coordinates");
        }

        ChargingStationEntity station = stationRepository
                .findByProviderIdAndOcpiLocationId(provider.getId(), loc.id())
                .orElseGet(() -> {
                    ChargingStationEntity s = new ChargingStationEntity();
                    s.setProvider(provider);
                    s.setOcpiLocationId(loc.id());
                    return s;
                });

        station.setName(loc.name() != null && !loc.name().isBlank() ? loc.name() : "Station " + loc.id());
        station.setAddress(loc.address() != null ? loc.address() : "");
        station.setCity(loc.city() != null ? loc.city() : "");
        station.setPostalCode(loc.postalCode());
        station.setState(loc.state());
        station.setCountryCode(loc.country() != null && loc.country().length() <= 3 ? loc.country() : provider.getCountryCode());
        station.setLatitude(new BigDecimal(loc.coordinates().latitude()));
        station.setLongitude(new BigDecimal(loc.coordinates().longitude()));
        station.setPublishAllowed(loc.publish() == null || loc.publish());
        station.setDataSource(dataSource);
        station.setLastUpdated(loc.lastUpdated() != null ? loc.lastUpdated() : Instant.now());
        station.setSyncedAt(Instant.now());

        if (loc.openingTimes() != null) {
            try {
                station.setOpeningTimesJson(objectMapper.writeValueAsString(loc.openingTimes()));
            } catch (Exception ignored) {
                // Keep nullable if unserializable
            }
        }

        ChargingStationEntity saved = stationRepository.save(station);
        evseService.syncEvses(saved, loc.evses(), dataSource);
        return saved;
    }
}
