package com.chargemate.ocpi.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "chargemate.ocpi")
public record OcpiProperties(
        String countryCode,
        String partyId,
        String publicBaseUrl,
        String businessName,
        String businessWebsite,
        int connectTimeoutMs,
        int readTimeoutMs,
        int maxRetries,
        long initialBackoffMs,
        boolean schedulerEnabled,
        long schedulerFixedDelayMs,
        String credentialEncryptionKey,
        String adminApiKey,
        List<String> allowedOrigins,
        boolean allowInsecurePartnerUrls,
        long fullSyncIntervalSeconds
) {
    public OcpiProperties {
        if (countryCode == null || countryCode.isBlank()) countryCode = "IN";
        if (partyId == null || partyId.isBlank()) partyId = "CHM";
        if (publicBaseUrl == null || publicBaseUrl.isBlank()) publicBaseUrl = "http://localhost:8090";
        if (connectTimeoutMs <= 0) connectTimeoutMs = 5000;
        if (readTimeoutMs <= 0) readTimeoutMs = 15000;
        if (maxRetries <= 0) maxRetries = 3;
        if (initialBackoffMs <= 0) initialBackoffMs = 250;
        if (fullSyncIntervalSeconds <= 0) fullSyncIntervalSeconds = 86_400;
        if (allowedOrigins == null) allowedOrigins = List.of("http://localhost:8080");
    }
}
