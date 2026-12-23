package com.chargemate.ocpi.api.service;

import com.chargemate.ocpi.api.dto.ChargeMateApiDtos.*;
import com.chargemate.ocpi.domain.entity.*;
import com.chargemate.ocpi.domain.enums.EvseStatus;
import com.chargemate.ocpi.domain.enums.FreshnessLevel;
import com.chargemate.ocpi.repository.*;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Authoritative station/EVSE aggregation service.
 * Enforces EVSE-slot availability logic:
 * - Never counts multiple connectors on the same EVSE as separate charging bays.
 * - Never counts UNKNOWN or RESERVED as available.
 * - Preserves FreshnessLevel and DataSource labels cleanly.
 */
@Service
@Transactional(readOnly = true)
public class StationQueryService {

    private final ChargingStationRepository stationRepository;
    private final ChargingEvseRepository evseRepository;
    private final ChargingConnectorRepository connectorRepository;
    private final StationTariffRepository tariffRepository;

    public StationQueryService(
            ChargingStationRepository stationRepository,
            ChargingEvseRepository evseRepository,
            ChargingConnectorRepository connectorRepository,
            StationTariffRepository tariffRepository
    ) {
        this.stationRepository = stationRepository;
        this.evseRepository = evseRepository;
        this.connectorRepository = connectorRepository;
        this.tariffRepository = tariffRepository;
    }

    public PagedStationsResponse findNearby(
            Double lat,
            Double lng,
            double radiusKm,
            String connectorFilter,
            BigDecimal minKw,
            Boolean availableOnly,
            String networkFilter,
            BigDecimal maxPricePerKwh,
            int page,
            int size
    ) {
        List<ChargingStationEntity> candidates;
        if (lat != null && lng != null) {
            double latDelta = radiusKm / 111.0;
            double lngDelta = radiusKm / Math.max(10.0, 111.0 * Math.cos(Math.toRadians(lat)));
            candidates = stationRepository.findPublishedInBoundingBox(
                    BigDecimal.valueOf(lat - latDelta),
                    BigDecimal.valueOf(lat + latDelta),
                    BigDecimal.valueOf(lng - lngDelta),
                    BigDecimal.valueOf(lng + lngDelta)
            );
        } else {
            candidates = stationRepository.findAllPublishedWithProvider();
        }

        if (candidates.isEmpty()) {
            return new PagedStationsResponse(List.of(), page, size, 0);
        }

        List<UUID> stationIds = candidates.stream().map(ChargingStationEntity::getId).toList();
        Map<UUID, List<ChargingEvseEntity>> evsesByStation = evseRepository.findByStationIdIn(stationIds)
                .stream().collect(Collectors.groupingBy(e -> e.getStation().getId()));

        List<UUID> allEvseIds = evsesByStation.values().stream()
                .flatMap(List::stream).map(ChargingEvseEntity::getId).toList();
        Map<UUID, List<ChargingConnectorEntity>> connectorsByEvse = allEvseIds.isEmpty()
                ? Map.of()
                : connectorRepository.findByEvseIdIn(allEvseIds)
                        .stream().collect(Collectors.groupingBy(c -> c.getEvse().getId()));

        Set<UUID> providerIds = candidates.stream().map(s -> s.getProvider().getId()).collect(Collectors.toSet());
        Map<UUID, Map<String, StationTariffEntity>> tariffsByProvider = new HashMap<>();
        for (UUID pid : providerIds) {
            Map<String, StationTariffEntity> tMap = tariffRepository.findByProviderId(pid).stream()
                    .collect(Collectors.toMap(StationTariffEntity::getOcpiTariffId, t -> t, (a, b) -> a));
            tariffsByProvider.put(pid, tMap);
        }

        Instant now = Instant.now();
        List<StationSummaryDto> filtered = new ArrayList<>();
        for (ChargingStationEntity station : candidates) {
            Double dist = null;
            if (lat != null && lng != null) {
                dist = GeoDistanceUtil.haversineKm(lat, lng,
                        station.getLatitude().doubleValue(), station.getLongitude().doubleValue());
                if (dist > radiusKm) continue;
            }

            if (networkFilter != null && !networkFilter.isBlank()
                    && !station.getProvider().getProviderName().toLowerCase(Locale.ROOT)
                            .contains(networkFilter.trim().toLowerCase(Locale.ROOT))) {
                continue;
            }

            List<ChargingEvseEntity> evses = evsesByStation.getOrDefault(station.getId(), List.of());
            List<ChargingConnectorEntity> stationConnectors = evses.stream()
                    .flatMap(e -> connectorsByEvse.getOrDefault(e.getId(), List.of()).stream())
                    .toList();

            StationSummaryDto summary = toStationSummary(
                    station, dist, evses, stationConnectors,
                    tariffsByProvider.getOrDefault(station.getProvider().getId(), Map.of()), now);

            if (connectorFilter != null && !connectorFilter.isBlank()) {
                boolean hasConn = summary.connectorTypes().stream()
                        .anyMatch(c -> c.equalsIgnoreCase(connectorFilter.trim()));
                if (!hasConn) continue;
            }
            if (minKw != null && (summary.maxPowerKw() == null || summary.maxPowerKw().compareTo(minKw) < 0)) {
                continue;
            }
            if (Boolean.TRUE.equals(availableOnly) && summary.availability().availableEvses() <= 0) {
                continue;
            }
            if (maxPricePerKwh != null) {
                if (summary.primaryTariff() == null || summary.primaryTariff().energyPricePerKwh() == null
                        || summary.primaryTariff().energyPricePerKwh().compareTo(maxPricePerKwh) > 0) {
                    continue;
                }
            }
            filtered.add(summary);
        }

        filtered.sort((a, b) -> {
            if (a.distanceKm() != null && b.distanceKm() != null) {
                return Double.compare(a.distanceKm(), b.distanceKm());
            }
            return a.name().compareToIgnoreCase(b.name());
        });

        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        int fromIdx = Math.min(safePage * safeSize, filtered.size());
        int toIdx = Math.min(fromIdx + safeSize, filtered.size());
        return new PagedStationsResponse(filtered.subList(fromIdx, toIdx), safePage, safeSize, filtered.size());
    }

    public StationDetailDto getStationDetail(String idOrLegacyId) {
        ChargingStationEntity station = resolveStation(idOrLegacyId);
        List<ChargingEvseEntity> evses = evseRepository.findByStationId(station.getId());
        List<ChargingConnectorEntity> connectors = connectorRepository.findByEvseStationId(station.getId());
        Map<String, StationTariffEntity> tariffs = tariffRepository.findByProviderId(station.getProvider().getId())
                .stream().collect(Collectors.toMap(StationTariffEntity::getOcpiTariffId, t -> t, (a, b) -> a));

        Instant now = Instant.now();
        StationSummaryDto summary = toStationSummary(station, null, evses, connectors, tariffs, now);

        Map<UUID, List<ChargingConnectorEntity>> connsByEvse = connectors.stream()
                .collect(Collectors.groupingBy(c -> c.getEvse().getId()));
        List<EvseDto> evseDtos = evses.stream()
                .map(e -> toEvseDto(e, connsByEvse.getOrDefault(e.getId(), List.of()), now))
                .toList();

        Set<String> referencedTariffs = connectors.stream()
                .map(ChargingConnectorEntity::getTariffId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        List<TariffSummaryDto> tariffDtos = tariffs.values().stream()
                .filter(t -> referencedTariffs.isEmpty() || referencedTariffs.contains(t.getOcpiTariffId()))
                .map(this::toTariffDto)
                .toList();

        return new StationDetailDto(summary, evseDtos, tariffDtos);
    }

    public AvailabilitySummaryDto getStationAvailability(String idOrLegacyId) {
        ChargingStationEntity station = resolveStation(idOrLegacyId);
        List<ChargingEvseEntity> evses = evseRepository.findByStationId(station.getId());
        return computeAvailabilitySummary(station, evses, Instant.now());
    }

    public List<EvseDto> getStationEvses(String idOrLegacyId) {
        ChargingStationEntity station = resolveStation(idOrLegacyId);
        List<ChargingEvseEntity> evses = evseRepository.findByStationId(station.getId());
        Map<UUID, List<ChargingConnectorEntity>> connsByEvse = connectorRepository.findByEvseStationId(station.getId())
                .stream().collect(Collectors.groupingBy(c -> c.getEvse().getId()));
        Instant now = Instant.now();
        return evses.stream()
                .map(e -> toEvseDto(e, connsByEvse.getOrDefault(e.getId(), List.of()), now))
                .toList();
    }

    public List<ConnectorDto> getStationConnectors(String idOrLegacyId) {
        ChargingStationEntity station = resolveStation(idOrLegacyId);
        return connectorRepository.findByEvseStationId(station.getId()).stream()
                .map(this::toConnectorDto)
                .toList();
    }

    public List<TariffSummaryDto> getStationTariffs(String idOrLegacyId) {
        return getStationDetail(idOrLegacyId).tariffs();
    }

    private ChargingStationEntity resolveStation(String idOrLegacyId) {
        try {
            UUID uuid = UUID.fromString(idOrLegacyId);
            return stationRepository.findById(uuid)
                    .orElseThrow(() -> new EntityNotFoundException("Station not found: " + idOrLegacyId));
        } catch (IllegalArgumentException ignored) {
            return stationRepository.findFirstByLegacyStationId(idOrLegacyId)
                    .orElseThrow(() -> new EntityNotFoundException("Station not found: " + idOrLegacyId));
        }
    }

    public AvailabilitySummaryDto computeAvailabilitySummary(
            ChargingStationEntity station,
            List<ChargingEvseEntity> evses,
            Instant now
    ) {
        int available = 0;
        int occupied = 0;
        int unavailable = 0;
        int unknown = 0;
        Instant latestEvseUpdate = null;

        for (ChargingEvseEntity evse : evses) {
            EvseStatus st = evse.getEvseStatus();
            if (st.isAvailableSlot()) available++;
            else if (st.isOccupiedSlot()) occupied++;
            else if (st.isUnavailableSlot()) unavailable++;
            else unknown++;

            if (evse.getLastUpdated() != null && (latestEvseUpdate == null || evse.getLastUpdated().isAfter(latestEvseUpdate))) {
                latestEvseUpdate = evse.getLastUpdated();
            }
        }

        Instant effectiveUpdated = latestEvseUpdate != null ? latestEvseUpdate : station.getLastUpdated();
        boolean verified = !evses.isEmpty() && (available + occupied + unavailable > 0);
        FreshnessLevel freshness = verified ? FreshnessLevel.evaluate(effectiveUpdated, now) : FreshnessLevel.UNKNOWN;

        return new AvailabilitySummaryDto(
                station.getId(),
                evses.size(),
                available,
                occupied,
                unavailable,
                unknown,
                verified,
                freshness,
                effectiveUpdated,
                station.getDataSource().name(),
                station.getProvider().isSimulated(),
                PredictionPlaceholderDto.notDeployed()
        );
    }

    private StationSummaryDto toStationSummary(
            ChargingStationEntity station,
            Double distanceKm,
            List<ChargingEvseEntity> evses,
            List<ChargingConnectorEntity> connectors,
            Map<String, StationTariffEntity> tariffs,
            Instant now
    ) {
        BigDecimal maxKw = connectors.stream()
                .map(ChargingConnectorEntity::getMaxElectricPower)
                .filter(Objects::nonNull)
                .max(Integer::compareTo)
                .map(watts -> BigDecimal.valueOf(watts).divide(BigDecimal.valueOf(1000), 1, RoundingMode.HALF_UP))
                .orElse(null);

        List<String> connectorTypes = connectors.stream()
                .map(ChargingConnectorEntity::getConnectorType)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        TariffSummaryDto primaryTariff = connectors.stream()
                .map(ChargingConnectorEntity::getTariffId)
                .filter(Objects::nonNull)
                .map(tariffs::get)
                .filter(Objects::nonNull)
                .findFirst()
                .or(() -> tariffs.values().stream().findFirst())
                .map(this::toTariffDto)
                .orElse(null);

        Double roundedDist = distanceKm != null ? Math.round(distanceKm * 100.0) / 100.0 : null;
        return new StationSummaryDto(
                station.getId(),
                station.getOcpiLocationId(),
                station.getLegacyStationId(),
                station.getProvider().getId(),
                station.getProvider().getProviderName(),
                station.getName(),
                station.getAddress(),
                station.getCity(),
                station.getState(),
                station.getCountryCode(),
                station.getLatitude(),
                station.getLongitude(),
                roundedDist,
                maxKw,
                connectorTypes,
                computeAvailabilitySummary(station, evses, now),
                primaryTariff
        );
    }

    private EvseDto toEvseDto(ChargingEvseEntity evse, List<ChargingConnectorEntity> connectors, Instant now) {
        return new EvseDto(
                evse.getId(),
                evse.getOcpiEvseUid(),
                evse.getEvseId(),
                evse.getEvseStatus(),
                evse.getOcpiRawStatus(),
                evse.getPhysicalReference(),
                evse.getFloorLevel(),
                evse.getLastUpdated(),
                FreshnessLevel.evaluate(evse.getLastUpdated(), now),
                connectors.stream().map(this::toConnectorDto).toList()
        );
    }

    private ConnectorDto toConnectorDto(ChargingConnectorEntity c) {
        BigDecimal kw = c.getMaxElectricPower() != null
                ? BigDecimal.valueOf(c.getMaxElectricPower()).divide(BigDecimal.valueOf(1000), 1, RoundingMode.HALF_UP)
                : null;
        return new ConnectorDto(
                c.getId(),
                c.getOcpiConnectorId(),
                c.getConnectorType(),
                c.getFormat(),
                c.getPowerType(),
                c.getMaxVoltage(),
                c.getMaxAmperage(),
                c.getMaxElectricPower(),
                kw,
                c.getTariffId()
        );
    }

    private TariffSummaryDto toTariffDto(StationTariffEntity t) {
        return new TariffSummaryDto(
                t.getId(),
                t.getOcpiTariffId(),
                t.getCurrency(),
                t.getEnergyPricePerKwh(),
                t.getFlatFee(),
                t.getParkingFeePerHour(),
                t.getTimeRestrictionsSummary(),
                t.getLastUpdated()
        );
    }
}
