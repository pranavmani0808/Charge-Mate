package com.chargemate.ocpi;

import com.chargemate.ocpi.domain.enums.EvseStatus;
import com.chargemate.ocpi.domain.enums.FreshnessLevel;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.assertj.core.api.Assertions.assertThat;

class OcpiStatusMappingTest {

    @Test
    void mapsAllStandardOcpiEvseStatusesAccurately() {
        assertThat(EvseStatus.fromOcpiStatus("AVAILABLE")).isEqualTo(EvseStatus.AVAILABLE);
        assertThat(EvseStatus.fromOcpiStatus("CHARGING")).isEqualTo(EvseStatus.CHARGING);
        assertThat(EvseStatus.fromOcpiStatus("RESERVED")).isEqualTo(EvseStatus.RESERVED);
        assertThat(EvseStatus.fromOcpiStatus("BLOCKED")).isEqualTo(EvseStatus.BLOCKED);
        assertThat(EvseStatus.fromOcpiStatus("OUTOFORDER")).isEqualTo(EvseStatus.OUTOFORDER);
        assertThat(EvseStatus.fromOcpiStatus("INOPERATIVE")).isEqualTo(EvseStatus.INOPERATIVE);
        assertThat(EvseStatus.fromOcpiStatus("UNKNOWN")).isEqualTo(EvseStatus.UNKNOWN);
        assertThat(EvseStatus.fromOcpiStatus("PLANNED")).isEqualTo(EvseStatus.UNKNOWN);
        assertThat(EvseStatus.fromOcpiStatus("REMOVED")).isEqualTo(EvseStatus.UNKNOWN);
        assertThat(EvseStatus.fromOcpiStatus(null)).isEqualTo(EvseStatus.UNKNOWN);
    }

    @Test
    void neverTreatsUnknownOrReservedAsAvailableSlot() {
        assertThat(EvseStatus.AVAILABLE.isAvailableSlot()).isTrue();
        assertThat(EvseStatus.UNKNOWN.isAvailableSlot()).isFalse();
        assertThat(EvseStatus.RESERVED.isAvailableSlot()).isFalse();
        assertThat(EvseStatus.RESERVED.isOccupiedSlot()).isTrue();
        assertThat(EvseStatus.CHARGING.isOccupiedSlot()).isTrue();
        assertThat(EvseStatus.OUTOFORDER.isUnavailableSlot()).isTrue();
        assertThat(EvseStatus.INOPERATIVE.isUnavailableSlot()).isTrue();
        assertThat(EvseStatus.BLOCKED.isUnavailableSlot()).isTrue();
    }

    @Test
    void evaluatesFreshnessLevelsDeterministically() {
        Instant now = Instant.parse("2026-12-01T10:00:00Z");
        assertThat(FreshnessLevel.evaluate(now.minus(2, ChronoUnit.MINUTES), now)).isEqualTo(FreshnessLevel.FRESH);
        assertThat(FreshnessLevel.evaluate(now.minus(5, ChronoUnit.MINUTES), now)).isEqualTo(FreshnessLevel.FRESH);
        assertThat(FreshnessLevel.evaluate(now.minus(12, ChronoUnit.MINUTES), now)).isEqualTo(FreshnessLevel.DELAYED);
        assertThat(FreshnessLevel.evaluate(now.minus(45, ChronoUnit.MINUTES), now)).isEqualTo(FreshnessLevel.STALE);
        assertThat(FreshnessLevel.evaluate(null, now)).isEqualTo(FreshnessLevel.UNKNOWN);
    }
}
