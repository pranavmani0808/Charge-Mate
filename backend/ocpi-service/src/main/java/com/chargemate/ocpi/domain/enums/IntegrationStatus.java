package com.chargemate.ocpi.domain.enums;

public enum IntegrationStatus {
    PENDING,
    DISCOVERED,
    REGISTERED,
    ACTIVE,
    DEGRADED,
    DISABLED,
    SIMULATED;

    /** Only these may be shown to drivers. A REGISTERED partner is connected and syncing but still hidden. */
    public boolean isLive() {
        return this == ACTIVE || this == DEGRADED || this == SIMULATED;
    }
}
