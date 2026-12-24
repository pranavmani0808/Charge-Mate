package com.chargemate.ocpi.ocpi.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public final class OcpiCredentialsDto {

    private OcpiCredentialsDto() {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Credentials(
            String token,
            String url,
            List<CredentialsRole> roles
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record CredentialsRole(
            String role,
            @JsonProperty("business_details") BusinessDetails businessDetails,
            @JsonProperty("party_id") String partyId,
            @JsonProperty("country_code") String countryCode
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record BusinessDetails(
            String name,
            String website,
            Image logo
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Image(
            String url,
            String thumbnail,
            String category,
            String type,
            Integer width,
            Integer height
    ) {}
}
