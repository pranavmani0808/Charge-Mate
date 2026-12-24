package com.chargemate.ocpi.ocpi.client;

public class OcpiRateLimitException extends OcpiClientException {
    private final long retryAfterSeconds;

    public OcpiRateLimitException(String message, long retryAfterSeconds) {
        super(message, 429, 3001);
        this.retryAfterSeconds = retryAfterSeconds;
    }

    public long getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}
