package com.chargemate.ocpi.ocpi.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;
import java.util.List;

public final class OcpiLocationDtos {

    private OcpiLocationDtos() {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Location(
            @JsonProperty("country_code") String countryCode,
            @JsonProperty("party_id") String partyId,
            String id,
            Boolean publish,
            String name,
            String address,
            String city,
            @JsonProperty("postal_code") String postalCode,
            String state,
            String country,
            GeoLocation coordinates,
            List<Evse> evses,
            OperatorBusinessDetails operator,
            @JsonProperty("time_zone") String timeZone,
            @JsonProperty("opening_times") Hours openingTimes,
            @JsonProperty("last_updated") Instant lastUpdated
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record GeoLocation(
            String latitude,
            String longitude
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record OperatorBusinessDetails(
            String name,
            String website
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Evse(
            String uid,
            @JsonProperty("evse_id") String evseId,
            String status,
            List<String> capabilities,
            List<Connector> connectors,
            @JsonProperty("floor_level") String floorLevel,
            @JsonProperty("physical_reference") String physicalReference,
            @JsonProperty("last_updated") Instant lastUpdated
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Connector(
            String id,
            String standard,
            String format,
            @JsonProperty("power_type") String powerType,
            @JsonProperty("max_voltage") Integer maxVoltage,
            @JsonProperty("max_amperage") Integer maxAmperage,
            @JsonProperty("max_electric_power") Integer maxElectricPower,
            @JsonProperty("tariff_ids") List<String> tariffIds,
            @JsonProperty("terms_and_conditions") String termsAndConditions,
            @JsonProperty("last_updated") Instant lastUpdated
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Hours(
            @JsonProperty("twentyfourseven") Boolean twentyFourSeven,
            @JsonProperty("regular_hours") List<RegularHours> regularHours
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record RegularHours(
            int weekday,
            @JsonProperty("period_begin") String periodBegin,
            @JsonProperty("period_end") String periodEnd
    ) {}
}
