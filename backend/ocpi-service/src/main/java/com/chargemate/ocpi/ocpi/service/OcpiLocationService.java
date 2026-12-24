package com.chargemate.ocpi.ocpi.service;

import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.entity.ChargingStationEntity;
import com.chargemate.ocpi.domain.enums.DataSourceType;
import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.Location;
import com.chargemate.ocpi.repository.ChargingStationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Phase A.3: OCPI Locations persistence and incremental last_updated synchronization.
 */
@Service
public class OcpiLocationService {

    private static final Logger log = LoggerFactory.getLogger(OcpiLocationService.class);

    private final ChargingStationRepository stationRepository;
    private final OcpiEvseService evseService;
    private final ObjectMapper objectMapper;

    public record PersistResult(int processed, int rejected) {}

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
    public PersistResult persistLocations(ChargingProviderEntity provider, List<Location> locations, DataSourceType dataSource) {
        int processed = 0;
        int rejected = 0;
        for (Location loc : locations) {
            String problem = problemWith(loc);
            if (problem != null) {
                rejected++;
                log.warn("Skipping location id={} from provider={}: {}", loc.id(), provider.getProviderName(), problem);
                continue;
            }
            upsertLocation(provider, loc, dataSource, false);
            processed++;
        }
        return new PersistResult(processed, rejected);
    }

    /** Hides stations a complete location list no longer contains. They reappear if the partner sends them again. */
    @Transactional
    public int hideStationsMissingFrom(ChargingProviderEntity provider, List<Location> completeList) {
        Set<String> present = new HashSet<>();
        completeList.forEach(l -> present.add(l.id()));
        int hidden = 0;
        for (ChargingStationEntity station : stationRepository.findByProviderId(provider.getId())) {
            if (station.isPublishAllowed() && !present.contains(station.getOcpiLocationId())) {
                station.setPublishAllowed(false);
                stationRepository.save(station);
                hidden++;
            }
        }
        return hidden;
    }

    /**
     * @param partial true for an OCPI PATCH, where a missing field means "unchanged"
     */
    @Transactional
    public ChargingStationEntity upsertLocation(
            ChargingProviderEntity provider, Location loc, DataSourceType dataSource, boolean partial) {
        ChargingStationEntity station = loc.id() == null ? null : stationRepository
                .findByProviderIdAndOcpiLocationId(provider.getId(), loc.id()).orElse(null);
        if (station == null || !partial || loc.coordinates() != null) {
            String problem = problemWith(loc);
            if (problem != null) {
                throw new IllegalArgumentException("OCPI Location " + problem);
            }
        }
        if (station == null) {
            station = new ChargingStationEntity();
            station.setProvider(provider);
            station.setOcpiLocationId(loc.id());
        } else if (loc.lastUpdated() != null && station.getLastUpdated() != null
                && loc.lastUpdated().isBefore(station.getLastUpdated())) {
            // An older copy arrived after a newer one. EVSEs carry their own timestamps, so still check those.
            if (loc.evses() != null) {
                for (var evse : loc.evses()) {
                    if (evse.uid() != null) evseService.upsertSingleEvse(station, evse, dataSource, false);
                }
            }
            return station;
        }

        if (!partial || loc.name() != null) {
            station.setName(loc.name() != null && !loc.name().isBlank() ? loc.name() : "Station " + loc.id());
        }
        if (!partial || loc.address() != null) station.setAddress(loc.address() != null ? loc.address() : "");
        if (!partial || loc.city() != null) station.setCity(loc.city() != null ? loc.city() : "");
        if (!partial || loc.postalCode() != null) station.setPostalCode(loc.postalCode());
        if (!partial || loc.state() != null) station.setState(loc.state());
        if (!partial || loc.country() != null) {
            station.setCountryCode(loc.country() != null && loc.country().length() >= 2 && loc.country().length() <= 3
                    ? loc.country() : provider.getCountryCode());
        }
        if (loc.coordinates() != null) {
            station.setLatitude(coordinate(loc.coordinates().latitude()));
            station.setLongitude(coordinate(loc.coordinates().longitude()));
        }
        if (!partial || loc.publish() != null) station.setPublishAllowed(loc.publish() == null || loc.publish());
        if (!partial || loc.timeZone() != null) station.setTimeZone(loc.timeZone());
        if (!partial || loc.openingTimes() != null) {
            station.setOpeningTimesJson(loc.openingTimes() != null
                    ? objectMapper.writeValueAsString(loc.openingTimes()) : null);
        }
        station.setDataSource(dataSource);
        station.setLastUpdated(loc.lastUpdated() != null ? loc.lastUpdated() : Instant.now());
        station.setSyncedAt(Instant.now());

        ChargingStationEntity saved = stationRepository.save(station);
        evseService.syncEvses(saved, loc.evses(), dataSource);
        return saved;
    }

    private static String problemWith(Location loc) {
        if (loc.id() == null || loc.id().isBlank()) return "is missing its id";
        if (loc.coordinates() == null) return "is missing coordinates";
        try {
            double lat = coordinate(loc.coordinates().latitude()).doubleValue();
            double lng = coordinate(loc.coordinates().longitude()).doubleValue();
            if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat == 0 && lng == 0)) {
                return "has impossible coordinates " + lat + "," + lng;
            }
        } catch (RuntimeException ex) {
            return "has unreadable coordinates";
        }
        return null;
    }

    private static BigDecimal coordinate(String value) {
        return new BigDecimal(value.trim()).setScale(6, RoundingMode.HALF_UP);
    }
}
