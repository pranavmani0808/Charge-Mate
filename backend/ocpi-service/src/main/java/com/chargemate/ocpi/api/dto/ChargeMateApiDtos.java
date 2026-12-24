package com.chargemate.ocpi.api.dto;

import com.chargemate.ocpi.domain.enums.EvseStatus;
import com.chargemate.ocpi.domain.enums.FreshnessLevel;
import com.chargemate.ocpi.domain.enums.IntegrationStatus;
import com.chargemate.ocpi.domain.enums.ProviderAdapterType;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ChargeMateApiDtos {

    private ChargeMateApiDtos() {}

    public record AvailabilitySummaryDto(
            UUID stationId,
            int totalEvses,
            int availableEvses,
            int occupiedEvses,
            int unavailableEvses,
            int unknownEvses,
            boolean availabilityVerified,
            FreshnessLevel freshness,
            Instant lastUpdated,
            String dataSource,
            boolean simulated,
            PredictionPlaceholderDto mlPrediction,
            Instant confirmedAt
    ) {}

    /**
     * Clearly separated predictive availability placeholder for future Python FastAPI ML integration.
     * Always reports NOT_DEPLOYED unless an external ML model provides verified inference.
     */
    public record PredictionPlaceholderDto(
            String modelStatus,
            Integer expectedAvailableEvses,
            Double compatibilityProbability,
            Integer estimatedWaitMinutes,
            String peakHourDemand,
            Double confidence
    ) {
        public static PredictionPlaceholderDto notDeployed() {
            return new PredictionPlaceholderDto("NOT_DEPLOYED", null, null, null, null, null);
        }
    }

    public record ConnectorDto(
            UUID id,
            String ocpiConnectorId,
            String connectorType,
            String format,
            String powerType,
            Integer maxVoltage,
            Integer maxAmperage,
            Integer maxElectricPowerWatts,
            BigDecimal maxPowerKw,
            String tariffId
    ) {}

    public record EvseDto(
            UUID id,
            String ocpiEvseUid,
            String evseId,
            EvseStatus status,
            String ocpiRawStatus,
            String physicalReference,
            String floorLevel,
            Instant lastUpdated,
            FreshnessLevel freshness,
            List<ConnectorDto> connectors
    ) {}

    public record TariffSummaryDto(
            UUID id,
            String ocpiTariffId,
            String currency,
            BigDecimal energyPricePerKwh,
            BigDecimal flatFee,
            BigDecimal parkingFeePerHour,
            String timeRestrictionsSummary,
            Instant lastUpdated,
            BigDecimal energyVatPercent,
            BigDecimal energyPriceInclVat,
            BigDecimal timePricePerHour,
            BigDecimal timePriceInclVat,
            boolean priceVaries
    ) {}

    /** Bays that offer one connector type. availableEvses is null when availability is not verified. */
    public record ConnectorGroupDto(
            String type,
            BigDecimal maxPowerKw,
            int evseCount,
            Integer availableEvses
    ) {}

    public record StationSummaryDto(
            UUID id,
            String ocpiLocationId,
            String legacyStationId,
            UUID providerId,
            String providerName,
            String name,
            String address,
            String city,
            String state,
            String countryCode,
            BigDecimal latitude,
            BigDecimal longitude,
            Double distanceKm,
            BigDecimal maxPowerKw,
            List<String> connectorTypes,
            AvailabilitySummaryDto availability,
            TariffSummaryDto primaryTariff,
            List<ConnectorGroupDto> connectorGroups,
            Boolean openNow,
            String openingHours
    ) {}

    public record StationDetailDto(
            StationSummaryDto station,
            List<EvseDto> evses,
            List<TariffSummaryDto> tariffs
    ) {}

    public record PagedStationsResponse(
            List<StationSummaryDto> items,
            int page,
            int size,
            long total
    ) {}

    public record ProviderDto(
            UUID id,
            String providerName,
            ProviderAdapterType adapterType,
            String countryCode,
            String partyId,
            String baseUrl,
            String ocpiVersion,
            IntegrationStatus integrationStatus,
            int syncIntervalSeconds,
            int rateLimitRpm,
            boolean simulated,
            boolean supportsTariffs,
            boolean supportsSessions,
            boolean supportsCdrs,
            Instant lastSyncAt
    ) {}

    /** What anyone may see about a partner. */
    public record PublicProviderDto(
            UUID id,
            String providerName,
            ProviderAdapterType adapterType,
            String countryCode,
            String partyId,
            String ocpiVersion,
            IntegrationStatus integrationStatus,
            int syncIntervalSeconds,
            boolean simulated,
            boolean supportsTariffs,
            boolean supportsSessions,
            boolean supportsCdrs,
            Instant lastSyncAt
    ) {}

    /** Shown once. ChargeMate keeps only an encrypted copy. */
    public record RegistrationTokenResponse(
            String token,
            String versionsUrl,
            String partyId,
            String countryCode
    ) {}

    public record ReadinessResponse(
            UUID providerId,
            IntegrationStatus status,
            boolean readyToActivate,
            List<String> blockers,
            List<String> warnings,
            int stations,
            int publishedStations,
            int evses,
            int evsesWithKnownStatus,
            int connectors,
            int connectorsWithPrice,
            Instant lastSyncAt,
            Instant lastPushAt
    ) {}

    public record SyncLogDto(
            Long id,
            String syncType,
            String syncStatus,
            int recordsProcessed,
            Integer httpStatus,
            String errorMessage,
            Instant startedAt,
            Instant completedAt
    ) {}

    public record ProviderSyncStatusResponse(
            ProviderDto provider,
            List<SyncLogDto> recentLogs
    ) {}

    public record CreateProviderRequest(
            @NotBlank @Size(max = 120) String providerName,
            @NotNull ProviderAdapterType adapterType,
            @NotBlank @Size(min = 2, max = 2) String countryCode,
            @NotBlank @Size(min = 1, max = 3) String partyId,
            @Size(max = 500) String baseUrl,
            @Size(max = 500) String versionsUrl,
            @Min(30) @Max(86400) Integer syncIntervalSeconds,
            @Min(1) @Max(6000) Integer rateLimitRpm,
            Boolean simulated
    ) {}

    public record RegisterCredentialsRequest(
            @NotBlank @Size(max = 1024) String tokenA
    ) {}
}
