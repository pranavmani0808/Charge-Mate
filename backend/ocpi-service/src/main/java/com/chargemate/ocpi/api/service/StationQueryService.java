package com.chargemate.ocpi.api.service;

import com.chargemate.ocpi.api.dto.ChargeMateApiDtos.*;
import com.chargemate.ocpi.domain.entity.*;
import com.chargemate.ocpi.domain.enums.EvseStatus;
import com.chargemate.ocpi.domain.enums.FreshnessLevel;
import com.chargemate.ocpi.repository.*;
import com.chargemate.ocpi.api.service.TariffPricing.Component;
import com.chargemate.ocpi.ocpi.dto.OcpiTariffDto.Tariff;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.ZoneId;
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
            if (Boolean.TRUE.equals(availableOnly)
                    && (!summary.availability().availabilityVerified() || summary.availability().availableEvses() <= 0)) {
                continue;
            }
            if (maxPricePerKwh != null) {
                if (summary.primaryTariff() == null || summary.primaryTariff().energyPriceInclVat() == null
                        || summary.primaryTariff().energyPriceInclVat().compareTo(maxPricePerKwh) > 0) {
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
                .filter(StationQueryService::isInstalled)
                .map(e -> toEvseDto(e, connsByEvse.getOrDefault(e.getId(), List.of()), now))
                .toList();

        ZoneId zone = TariffPricing.zone(station.getTimeZone());
        List<TariffSummaryDto> tariffDtos = connectors.stream()
                .flatMap(c -> c.getAllTariffIds().stream())
                .distinct()
                .map(tariffs::get)
                .filter(Objects::nonNull)
                .map(t -> toTariffDto(t, zone, now, false))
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
                .filter(StationQueryService::isInstalled)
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
        ChargingStationEntity station = findStation(idOrLegacyId);
        // A station that is hidden, or whose partner is not live, does not exist as far as the public is concerned
        if (!station.isPublishAllowed() || !station.getProvider().getIntegrationStatus().isLive()) {
            throw new EntityNotFoundException("Station not found: " + idOrLegacyId);
        }
        return station;
    }

    private ChargingStationEntity findStation(String idOrLegacyId) {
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
        Instant confirmedAt = null;
        Instant lastSync = station.getProvider().getLastSyncAt();

        for (ChargingEvseEntity evse : evses) {
            if (!isInstalled(evse)) continue;
            // An idle bay's status can be hours old and still true, so what matters is when the partner last
            // confirmed it: directly, or through a successful sync that reported no change. The oldest bay counts.
            Instant confirmed = confirmedAt(evse, lastSync);
            if (confirmedAt == null || confirmed.isBefore(confirmedAt)) confirmedAt = confirmed;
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
        boolean reported = available + occupied + unavailable > 0;
        FreshnessLevel freshness = reported ? FreshnessLevel.evaluate(confirmedAt, now) : FreshnessLevel.UNKNOWN;
        // Stale counts are not live availability
        boolean verified = reported && freshness != FreshnessLevel.STALE;

        return new AvailabilitySummaryDto(
                station.getId(),
                available + occupied + unavailable + unknown,
                available,
                occupied,
                unavailable,
                unknown,
                verified,
                freshness,
                effectiveUpdated,
                station.getDataSource().name(),
                station.getProvider().isSimulated(),
                PredictionPlaceholderDto.notDeployed(),
                confirmedAt
        );
    }

    /** OCPI keeps removed and planned EVSEs in the list. Neither is a bay a driver can use. */
    private static boolean isInstalled(ChargingEvseEntity evse) {
        String raw = evse.getOcpiRawStatus();
        return !"REMOVED".equalsIgnoreCase(raw) && !"PLANNED".equalsIgnoreCase(raw);
    }

    private static Instant confirmedAt(ChargingEvseEntity evse, Instant lastSync) {
        Instant seen = evse.getSyncedAt();
        return lastSync != null && lastSync.isAfter(seen) ? lastSync : seen;
    }

    private StationSummaryDto toStationSummary(
            ChargingStationEntity station,
            Double distanceKm,
            List<ChargingEvseEntity> evses,
            List<ChargingConnectorEntity> connectors,
            Map<String, StationTariffEntity> tariffs,
            Instant now
    ) {
        Set<UUID> installed = evses.stream().filter(StationQueryService::isInstalled)
                .map(ChargingEvseEntity::getId).collect(Collectors.toSet());
        connectors = connectors.stream().filter(c -> installed.contains(c.getEvse().getId())).toList();
        AvailabilitySummaryDto availability = computeAvailabilitySummary(station, evses, now);
        ZoneId zone = TariffPricing.zone(station.getTimeZone());
        StationHours hours = StationHours.of(station.getOpeningTimesJson(), zone, now);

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

        TariffSummaryDto primaryTariff = primaryTariff(connectors, tariffs, zone, now);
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
                availability,
                primaryTariff,
                connectorGroups(evses, connectors, availability.availabilityVerified()),
                hours.openNow(),
                hours.summary()
        );
    }

    private static List<ConnectorGroupDto> connectorGroups(
            List<ChargingEvseEntity> evses, List<ChargingConnectorEntity> connectors, boolean verified) {
        Set<UUID> free = evses.stream().filter(e -> e.getEvseStatus().isAvailableSlot())
                .map(ChargingEvseEntity::getId).collect(Collectors.toSet());
        Map<String, List<ChargingConnectorEntity>> byType = connectors.stream()
                .collect(Collectors.groupingBy(ChargingConnectorEntity::getConnectorType, TreeMap::new, Collectors.toList()));
        return byType.entrySet().stream().map(entry -> {
            Set<UUID> bays = entry.getValue().stream().map(c -> c.getEvse().getId()).collect(Collectors.toSet());
            Integer watts = entry.getValue().stream().map(ChargingConnectorEntity::getMaxElectricPower)
                    .filter(Objects::nonNull).max(Integer::compareTo).orElse(null);
            return new ConnectorGroupDto(entry.getKey(), toKw(watts), bays.size(),
                    verified ? (int) bays.stream().filter(free::contains).count() : null);
        }).toList();
    }

    /**
     * The price a walk-up driver pays now. Only tariffs the partner attached to this station's connectors count:
     * any other tariff would be a guess. When connectors cost different amounts, the lowest is marked as varying.
     */
    private static TariffSummaryDto primaryTariff(
            List<ChargingConnectorEntity> connectors, Map<String, StationTariffEntity> tariffs, ZoneId zone, Instant now) {
        List<TariffSummaryDto> offers = new ArrayList<>();
        for (ChargingConnectorEntity connector : connectors) {
            connector.getAllTariffIds().stream()
                    .map(tariffs::get)
                    .filter(Objects::nonNull)
                    .filter(t -> walkUpRank(t, now) < Integer.MAX_VALUE)
                    .min(Comparator.comparingInt(t -> walkUpRank(t, now)))
                    .map(t -> toTariffDto(t, zone, now, false))
                    .ifPresent(offers::add);
        }
        TariffSummaryDto best = offers.stream()
                .filter(o -> o.energyPriceInclVat() != null)
                .min(Comparator.comparing(TariffSummaryDto::energyPriceInclVat))
                .orElseGet(() -> offers.isEmpty() ? null : offers.getFirst());
        if (best == null) return null;
        boolean differs = offers.stream().anyMatch(o -> o.energyPriceInclVat() == null
                ? best.energyPriceInclVat() != null
                : best.energyPriceInclVat() == null || o.energyPriceInclVat().compareTo(best.energyPriceInclVat()) != 0);
        return differs ? toTariffDto(tariffs.get(best.ocpiTariffId()), zone, now, true) : best;
    }

    private static int walkUpRank(StationTariffEntity entity, Instant now) {
        Tariff tariff = TariffPricing.parse(entity.getTariffJson());
        if (tariff == null || !TariffPricing.isValidAt(tariff, now)) return Integer.MAX_VALUE;
        if (tariff.type() == null) return 1;
        return switch (tariff.type()) {
            case "AD_HOC_PAYMENT" -> 0;
            case "REGULAR" -> 2;
            default -> Integer.MAX_VALUE; // profile tariffs need a charging preference the driver has not set
        };
    }

    private static BigDecimal toKw(Integer watts) {
        return watts == null ? null : BigDecimal.valueOf(watts).divide(BigDecimal.valueOf(1000), 1, RoundingMode.HALF_UP);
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
                FreshnessLevel.evaluate(confirmedAt(evse, evse.getStation().getProvider().getLastSyncAt()), now),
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

    private static TariffSummaryDto toTariffDto(StationTariffEntity t, ZoneId zone, Instant now, boolean differsByConnector) {
        Tariff tariff = TariffPricing.parse(t.getTariffJson());
        Component energy = TariffPricing.current(tariff, "ENERGY", now, zone);
        Component time = TariffPricing.current(tariff, "TIME", now, zone);
        Component flat = TariffPricing.current(tariff, "FLAT", now, zone);
        Component parking = TariffPricing.current(tariff, "PARKING_TIME", now, zone);
        return new TariffSummaryDto(
                t.getId(),
                t.getOcpiTariffId(),
                t.getCurrency(),
                energy != null ? energy.price() : null,
                flat != null ? flat.priceInclVat() : null,
                parking != null ? parking.priceInclVat() : null,
                t.getTimeRestrictionsSummary(),
                t.getLastUpdated(),
                energy != null ? energy.vatPercent() : null,
                energy != null ? energy.priceInclVat() : null,
                time != null ? time.price() : null,
                time != null ? time.priceInclVat() : null,
                differsByConnector || (energy != null && energy.varies()) || (energy == null && time != null && time.varies())
        );
    }
}
