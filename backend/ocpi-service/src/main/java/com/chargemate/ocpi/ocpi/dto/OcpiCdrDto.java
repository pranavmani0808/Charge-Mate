package com.chargemate.ocpi.ocpi.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;
import java.time.Instant;

@JsonIgnoreProperties(ignoreUnknown = true)
public record OcpiCdrDto(
        @JsonProperty("country_code") String countryCode,
        @JsonProperty("party_id") String partyId,
        String id,
        @JsonProperty("start_date_time") Instant startDateTime,
        @JsonProperty("end_date_time") Instant endDateTime,
        @JsonProperty("session_id") String sessionId,
        @JsonProperty("cdr_location") CdrLocation cdrLocation,
        String currency,
        @JsonProperty("total_cost") OcpiSessionDto.Price totalCost,
        @JsonProperty("total_energy") BigDecimal totalEnergy,
        @JsonProperty("total_time") BigDecimal totalTime,
        @JsonProperty("total_parking_time") BigDecimal totalParkingTime,
        @JsonProperty("last_updated") Instant lastUpdated
) {
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record CdrLocation(
            String id,
            @JsonProperty("evse_uid") String evseUid,
            @JsonProperty("connector_id") String connectorId
    ) {}
}
