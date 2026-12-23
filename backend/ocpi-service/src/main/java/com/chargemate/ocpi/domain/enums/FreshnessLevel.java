package com.chargemate.ocpi.domain.enums;

import java.time.Duration;
import java.time.Instant;

/**
 * Data freshness tiers for verified operator status reporting.
 */
public enum FreshnessLevel {
    FRESH,
    DELAYED,
    STALE,
    UNKNOWN;

    public static FreshnessLevel evaluate(Instant lastUpdated, Instant now) {
        if (lastUpdated == null || now == null) {
            return UNKNOWN;
        }
        Duration age = Duration.between(lastUpdated, now);
        if (age.isNegative()) {
            return FRESH;
        }
        long minutes = age.toMinutes();
        if (minutes <= 5) {
            return FRESH;
        }
        if (minutes <= 30) {
            return DELAYED;
        }
        return STALE;
    }
}
