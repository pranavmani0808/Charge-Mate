package com.chargemate.ocpi.ocpi.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public final class OcpiVersionDtos {

    private OcpiVersionDtos() {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record VersionEntry(
            String version,
            String url
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record VersionDetails(
            String version,
            List<EndpointInfo> endpoints
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record EndpointInfo(
            String identifier,
            String role,
            String url
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record SupportedModuleCheck(
            String version,
            @JsonProperty("required_endpoints_valid") boolean requiredEndpointsValid,
            List<EndpointInfo> endpoints
    ) {}
}
