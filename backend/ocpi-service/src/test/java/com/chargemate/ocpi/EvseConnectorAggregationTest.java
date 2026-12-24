package com.chargemate.ocpi;

import com.chargemate.ocpi.api.dto.ChargeMateApiDtos.AvailabilitySummaryDto;
import com.chargemate.ocpi.api.service.StationQueryService;
import com.chargemate.ocpi.domain.entity.ChargingEvseEntity;
import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.entity.ChargingStationEntity;
import com.chargemate.ocpi.domain.enums.DataSourceType;
import com.chargemate.ocpi.domain.enums.EvseStatus;
import com.chargemate.ocpi.domain.enums.FreshnessLevel;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class EvseConnectorAggregationTest {

    @Test
    void countsEvseSlotsNotConnectorsAndNeverCountsReservedOrUnknownAsFree() {
        StationQueryService queryService = new StationQueryService(null, null, null, null);

        ChargingProviderEntity provider = new ChargingProviderEntity();
        provider.setId(UUID.randomUUID());
        provider.setProviderName("Test CPO");
        provider.setSimulated(false);

        ChargingStationEntity station = new ChargingStationEntity();
        station.setId(UUID.randomUUID());
        station.setProvider(provider);
        station.setDataSource(DataSourceType.OCPI_CPO);
        Instant now = Instant.now();

        // EVSE 1: AVAILABLE (even if it has CCS2 + Type 2 connectors, it is ONE EVSE bay)
        ChargingEvseEntity evse1 = evse(EvseStatus.AVAILABLE, now.minus(1, ChronoUnit.MINUTES));
        // EVSE 2: RESERVED -> occupied, not available
        ChargingEvseEntity evse2 = evse(EvseStatus.RESERVED, now.minus(2, ChronoUnit.MINUTES));
        // EVSE 3: CHARGING -> occupied
        ChargingEvseEntity evse3 = evse(EvseStatus.CHARGING, now.minus(2, ChronoUnit.MINUTES));
        // EVSE 4: OUTOFORDER -> unavailable
        ChargingEvseEntity evse4 = evse(EvseStatus.OUTOFORDER, now.minus(3, ChronoUnit.MINUTES));
        // EVSE 5: UNKNOWN -> unknown (never counted available)
        ChargingEvseEntity evse5 = evse(EvseStatus.UNKNOWN, now.minus(3, ChronoUnit.MINUTES));

        AvailabilitySummaryDto summary = queryService.computeAvailabilitySummary(
                station, List.of(evse1, evse2, evse3, evse4, evse5), now);

        assertThat(summary.totalEvses()).isEqualTo(5);
        assertThat(summary.availableEvses()).isEqualTo(1);
        assertThat(summary.occupiedEvses()).isEqualTo(2);
        assertThat(summary.unavailableEvses()).isEqualTo(1);
        assertThat(summary.unknownEvses()).isEqualTo(1);
        assertThat(summary.availabilityVerified()).isTrue();
        assertThat(summary.freshness()).isEqualTo(FreshnessLevel.FRESH);
        assertThat(summary.mlPrediction().modelStatus()).isEqualTo("NOT_DEPLOYED");
    }

    @Test
    void marksAvailabilityUnverifiedWhenAllEvsesAreUnknown() {
        StationQueryService queryService = new StationQueryService(null, null, null, null);

        ChargingProviderEntity provider = new ChargingProviderEntity();
        provider.setId(UUID.randomUUID());
        ChargingStationEntity station = new ChargingStationEntity();
        station.setId(UUID.randomUUID());
        station.setProvider(provider);
        station.setDataSource(DataSourceType.OCPI_CPO);

        Instant now = Instant.now();
        AvailabilitySummaryDto summary = queryService.computeAvailabilitySummary(
                station, List.of(evse(EvseStatus.UNKNOWN, now)), now);

        assertThat(summary.availableEvses()).isZero();
        assertThat(summary.availabilityVerified()).isFalse();
        assertThat(summary.freshness()).isEqualTo(FreshnessLevel.UNKNOWN);
    }

    private static ChargingEvseEntity evse(EvseStatus status, Instant updated) {
        ChargingEvseEntity e = new ChargingEvseEntity();
        e.setId(UUID.randomUUID());
        e.setEvseStatus(status);
        e.setOcpiRawStatus(status.name());
        e.setLastUpdated(updated);
        return e;
    }
}
