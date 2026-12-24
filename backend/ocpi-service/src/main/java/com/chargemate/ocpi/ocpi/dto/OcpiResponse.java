package com.chargemate.ocpi.ocpi.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;

/**
 * Standard OCPI 2.2.1 response envelope.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record OcpiResponse<T>(
        T data,
        @JsonProperty("status_code") int statusCode,
        @JsonProperty("status_message") String statusMessage,
        Instant timestamp
) {
    public boolean isSuccess() {
        return statusCode >= 1000 && statusCode < 2000;
    }

    public static <T> OcpiResponse<T> ok(T data) {
        return new OcpiResponse<>(data, 1000, "Success", Instant.now());
    }

    public static <T> OcpiResponse<T> error(int statusCode, String message) {
        return new OcpiResponse<>(null, statusCode, message, Instant.now());
    }
}
