package com.chargemate.ocpi.ocpi.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class OcpiTariffDto {

    private OcpiTariffDto() {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Tariff(
            @JsonProperty("country_code") String countryCode,
            @JsonProperty("party_id") String partyId,
            String id,
            String currency,
            String type,
            List<TariffElement> elements,
            @JsonProperty("last_updated") Instant lastUpdated
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record TariffElement(
            @JsonProperty("price_components") List<PriceComponent> priceComponents,
            TariffRestrictions restrictions
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record PriceComponent(
            String type, // ENERGY, FLAT, PARKING_TIME, TIME
            BigDecimal price,
            BigDecimal vat,
            @JsonProperty("step_size") Integer stepSize
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record TariffRestrictions(
            @JsonProperty("start_time") String startTime,
            @JsonProperty("end_time") String endTime,
            @JsonProperty("start_date") String startDate,
            @JsonProperty("end_date") String endDate,
            @JsonProperty("day_of_week") List<String> dayOfWeek,
            @JsonProperty("min_power") BigDecimal minPower,
            @JsonProperty("max_power") BigDecimal maxPower
    ) {}
}
