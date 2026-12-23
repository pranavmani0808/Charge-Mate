package com.chargemate.ocpi.domain.enums;

import java.util.Locale;

/**
 * Authoritative ChargeMate EVSE availability status mapped from OCPI 2.2.1 Status.
 *
 * Mapping rules:
 * - AVAILABLE -> AVAILABLE (counted as free slot)
 * - CHARGING -> CHARGING (counted as occupied)
 * - RESERVED -> RESERVED (counted as occupied / NOT free)
 * - BLOCKED -> BLOCKED (counted as unavailable)
 * - OUTOFORDER -> OUTOFORDER (counted as unavailable)
 * - INOPERATIVE -> INOPERATIVE (counted as unavailable)
 * - REMOVED / PLANNED / UNKNOWN / null -> UNKNOWN (NEVER counted as available)
 */
public enum EvseStatus {
    AVAILABLE,
    CHARGING,
    RESERVED,
    BLOCKED,
    OUTOFORDER,
    INOPERATIVE,
    UNKNOWN;

    public static EvseStatus fromOcpiStatus(String rawStatus) {
        if (rawStatus == null || rawStatus.isBlank()) {
            return UNKNOWN;
        }
        return switch (rawStatus.trim().toUpperCase(Locale.ROOT)) {
            case "AVAILABLE" -> AVAILABLE;
            case "CHARGING" -> CHARGING;
            case "RESERVED" -> RESERVED;
            case "BLOCKED" -> BLOCKED;
            case "OUTOFORDER" -> OUTOFORDER;
            case "INOPERATIVE" -> INOPERATIVE;
            case "PLANNED", "REMOVED", "UNKNOWN" -> UNKNOWN;
            default -> UNKNOWN;
        };
    }

    public boolean isAvailableSlot() {
        return this == AVAILABLE;
    }

    public boolean isOccupiedSlot() {
        return this == CHARGING || this == RESERVED;
    }

    public boolean isUnavailableSlot() {
        return this == BLOCKED || this == OUTOFORDER || this == INOPERATIVE;
    }
}
