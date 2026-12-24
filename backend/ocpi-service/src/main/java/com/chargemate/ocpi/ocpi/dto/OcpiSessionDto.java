package com.chargemate.ocpi.ocpi.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;
import java.time.Instant;

@JsonIgnoreProperties(ignoreUnknown = true)
public record OcpiSessionDto(
        @JsonProperty("country_code") String countryCode,
        @JsonProperty("party_id") String partyId,
        String id,
        @JsonProperty("start_date_time") Instant startDateTime,
        @JsonProperty("end_date_time") Instant endDateTime,
        BigDecimal kwh,
        @JsonProperty("location_id") String locationId,
        @JsonProperty("evse_uid") String evseUid,
        @JsonProperty("connector_id") String connectorId,
        String currency,
        @JsonProperty("total_cost") Price totalCost,
        String status,
        @JsonProperty("last_updated") Instant lastUpdated
) {
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Price(
            @JsonProperty("excl_vat") BigDecimal exclVat,
            @JsonProperty("incl_vat") BigDecimal inclVat
    ) {}
}
