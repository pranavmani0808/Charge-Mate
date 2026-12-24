package com.chargemate.ocpi.ocpi.adapter;

import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.entity.ProviderCredentialEntity;
import com.chargemate.ocpi.domain.enums.DataSourceType;
import com.chargemate.ocpi.domain.enums.ProviderAdapterType;
import com.chargemate.ocpi.ocpi.client.OcpiClientException;
import com.chargemate.ocpi.ocpi.client.OcpiHttpClient;
import com.chargemate.ocpi.ocpi.dto.OcpiCdrDto;
import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.Location;
import com.chargemate.ocpi.ocpi.dto.OcpiSessionDto;
import com.chargemate.ocpi.ocpi.dto.OcpiTariffDto.Tariff;
import com.chargemate.ocpi.ocpi.dto.OcpiVersionDtos.SupportedModuleCheck;
import com.chargemate.ocpi.ocpi.service.*;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * Official OCPI 2.2.1 eMSP adapter consuming CPO REST endpoints cleanly.
 * Also handles MOCK_CPO while tagging all ingested data as SIMULATED.
 */
@Component
public class Ocpi221ProviderAdapter implements ProviderAdapter {

    private static final int DEFAULT_PAGE_LIMIT = 50;

    private final OcpiVersionService versionService;
    private final OcpiCredentialService credentialService;
    private final OcpiLocationService locationService;
    private final OcpiTariffService tariffService;
    private final OcpiSessionService sessionService;
    private final OcpiCdrService cdrService;
    private final OcpiHttpClient httpClient;

    public Ocpi221ProviderAdapter(
            OcpiVersionService versionService,
            OcpiCredentialService credentialService,
            OcpiLocationService locationService,
            OcpiTariffService tariffService,
            OcpiSessionService sessionService,
            OcpiCdrService cdrService,
            OcpiHttpClient httpClient
    ) {
        this.versionService = versionService;
        this.credentialService = credentialService;
        this.locationService = locationService;
        this.tariffService = tariffService;
        this.sessionService = sessionService;
        this.cdrService = cdrService;
        this.httpClient = httpClient;
    }

    @Override
    public boolean supports(ProviderAdapterType type) {
        return type == ProviderAdapterType.OCPI_2_2_1 || type == ProviderAdapterType.MOCK_CPO;
    }

    @Override
    public SupportedModuleCheck discoverVersions(ChargingProviderEntity provider, String bootstrapToken) {
        String token = bootstrapToken != null && !bootstrapToken.isBlank()
                ? bootstrapToken
                : credentialService.getDecryptedAccessToken(provider);
        return versionService.discoverAndValidate(provider, token);
    }

    @Override
    public void registerCredentials(ChargingProviderEntity provider, String tokenA) {
        credentialService.registerCredentials(provider, tokenA);
    }

    @Override
    public SyncSummary syncLocations(ChargingProviderEntity provider, Instant incrementalSince) {
        String token = credentialService.getDecryptedAccessToken(provider);
        ProviderCredentialEntity cred = credentialService.getCredentialRecord(provider);
        String baseEndpoint = versionService.resolveEndpoint(cred, "locations", "SENDER")
                .orElseThrow(() -> new OcpiClientException("CPO locations endpoint not configured", 502, 3000));

        String url = buildPaginatedQueryUrl(baseEndpoint, incrementalSince);
        var fetched = httpClient.fetchAll(url, token, Location.class);
        if (incrementalSince == null && fetched.items().isEmpty()) {
            // Treating an empty feed as "all stations closed" would wipe the partner off the map
            throw new OcpiClientException("Partner returned no readable locations for a full sync", 502, 3000);
        }
        DataSourceType dataSource = provider.isSimulated() ? DataSourceType.SIMULATED : DataSourceType.OCPI_CPO;
        var saved = locationService.persistLocations(provider, fetched.items(), dataSource);
        int rejected = fetched.rejected() + saved.rejected();
        if (incrementalSince == null && rejected == 0) {
            locationService.hideStationsMissingFrom(provider, fetched.items());
        }
        return new SyncSummary(saved.processed(), incrementalSince != null, rejected);
    }

    @Override
    public SyncSummary syncTariffs(ChargingProviderEntity provider) {
        if (!provider.isSupportsTariffs()) {
            return new SyncSummary(0, false);
        }
        String token = credentialService.getDecryptedAccessToken(provider);
        ProviderCredentialEntity cred = credentialService.getCredentialRecord(provider);
        var endpointOpt = versionService.resolveEndpoint(cred, "tariffs", "SENDER");
        if (endpointOpt.isEmpty()) {
            return new SyncSummary(0, false);
        }
        String url = buildPaginatedQueryUrl(endpointOpt.get(), null);
        var fetched = httpClient.fetchAll(url, token, Tariff.class);
        int processed = tariffService.persistTariffs(provider, fetched.items());
        if (fetched.rejected() == 0) {
            tariffService.removeTariffsMissingFrom(provider, fetched.items());
        }
        return new SyncSummary(processed, false, fetched.rejected());
    }

    @Override
    public SyncSummary syncSessions(ChargingProviderEntity provider, Instant incrementalSince) {
        if (!provider.isSupportsSessions()) {
            return new SyncSummary(0, false);
        }
        String token = credentialService.getDecryptedAccessToken(provider);
        ProviderCredentialEntity cred = credentialService.getCredentialRecord(provider);
        var endpointOpt = versionService.resolveEndpoint(cred, "sessions", "SENDER");
        if (endpointOpt.isEmpty()) {
            return new SyncSummary(0, false);
        }
        // OCPI 2.2.1 Sessions GET requires date_from
        Instant since = incrementalSince != null ? incrementalSince : Instant.now().minusSeconds(86_400);
        String url = buildPaginatedQueryUrl(endpointOpt.get(), since);
        List<OcpiSessionDto> sessions = httpClient.getAllPaginated(url, token, OcpiSessionDto.class);
        DataSourceType dataSource = provider.isSimulated() ? DataSourceType.SIMULATED : DataSourceType.OCPI_CPO;
        int processed = sessionService.persistSessions(provider, sessions, dataSource);
        return new SyncSummary(processed, incrementalSince != null);
    }

    @Override
    public SyncSummary syncCdrs(ChargingProviderEntity provider, Instant incrementalSince) {
        if (!provider.isSupportsCdrs()) {
            return new SyncSummary(0, false);
        }
        String token = credentialService.getDecryptedAccessToken(provider);
        ProviderCredentialEntity cred = credentialService.getCredentialRecord(provider);
        var endpointOpt = versionService.resolveEndpoint(cred, "cdrs", "SENDER");
        if (endpointOpt.isEmpty()) {
            return new SyncSummary(0, false);
        }
        String url = buildPaginatedQueryUrl(endpointOpt.get(), incrementalSince);
        List<OcpiCdrDto> cdrs = httpClient.getAllPaginated(url, token, OcpiCdrDto.class);
        int processed = cdrService.persistCdrs(provider, cdrs);
        return new SyncSummary(processed, incrementalSince != null);
    }

    private String buildPaginatedQueryUrl(String baseUrl, Instant dateFrom) {
        UriComponentsBuilder builder = UriComponentsBuilder.fromUriString(baseUrl)
                .queryParam("limit", DEFAULT_PAGE_LIMIT)
                .queryParam("offset", 0);
        if (dateFrom != null) {
            builder.queryParam("date_from", dateFrom.truncatedTo(ChronoUnit.SECONDS).toString());
        }
        return builder.build(true).toUriString();
    }
}
