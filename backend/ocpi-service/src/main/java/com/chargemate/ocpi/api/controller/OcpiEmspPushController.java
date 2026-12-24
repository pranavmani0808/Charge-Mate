package com.chargemate.ocpi.api.controller;

import com.chargemate.ocpi.config.OcpiProperties;
import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.entity.ChargingStationEntity;
import com.chargemate.ocpi.domain.enums.DataSourceType;
import com.chargemate.ocpi.domain.enums.SyncStatus;
import com.chargemate.ocpi.domain.enums.SyncType;
import com.chargemate.ocpi.domain.entity.ChargingEvseEntity;
import com.chargemate.ocpi.domain.enums.IntegrationStatus;
import com.chargemate.ocpi.ocpi.dto.OcpiCredentialsDto.Credentials;
import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.Connector;
import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.Evse;
import com.chargemate.ocpi.ocpi.dto.OcpiTariffDto.Tariff;
import com.chargemate.ocpi.ocpi.service.OcpiConnectorService;
import com.chargemate.ocpi.ocpi.service.OcpiCredentialService;
import com.chargemate.ocpi.ocpi.service.OcpiTariffService;
import com.chargemate.ocpi.repository.ChargingEvseRepository;
import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.Location;
import com.chargemate.ocpi.ocpi.dto.OcpiResponse;
import com.chargemate.ocpi.ocpi.dto.OcpiVersionDtos.*;
import com.chargemate.ocpi.ocpi.service.OcpiEvseService;
import com.chargemate.ocpi.ocpi.service.OcpiLocationService;
import com.chargemate.ocpi.ocpi.service.SyncAuditLogger;
import com.chargemate.ocpi.repository.ChargingProviderRepository;
import com.chargemate.ocpi.repository.ChargingStationRepository;
import com.chargemate.ocpi.security.OcpiAuthenticationFilter;
import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;
import java.util.function.BiConsumer;

/**
 * Inbound OCPI 2.2.1 eMSP interface: partners register here and push location, EVSE,
 * connector and tariff changes as they happen.
 * Protected by OcpiAuthenticationFilter (TOKEN_B validation).
 */
@RestController
@RequestMapping("/ocpi/emsp")
public class OcpiEmspPushController {

    private final OcpiProperties properties;
    private final ChargingProviderRepository providerRepository;
    private final ChargingStationRepository stationRepository;
    private final OcpiLocationService locationService;
    private final OcpiEvseService evseService;
    private final SyncAuditLogger syncAuditLogger;
    private final OcpiConnectorService connectorService;
    private final OcpiTariffService tariffService;
    private final OcpiCredentialService credentialService;
    private final ChargingEvseRepository evseRepository;

    public OcpiEmspPushController(
            OcpiProperties properties,
            ChargingProviderRepository providerRepository,
            ChargingStationRepository stationRepository,
            OcpiLocationService locationService,
            OcpiEvseService evseService,
            SyncAuditLogger syncAuditLogger,
            OcpiConnectorService connectorService,
            OcpiTariffService tariffService,
            OcpiCredentialService credentialService,
            ChargingEvseRepository evseRepository
    ) {
        this.properties = properties;
        this.providerRepository = providerRepository;
        this.stationRepository = stationRepository;
        this.locationService = locationService;
        this.evseService = evseService;
        this.syncAuditLogger = syncAuditLogger;
        this.connectorService = connectorService;
        this.tariffService = tariffService;
        this.credentialService = credentialService;
        this.evseRepository = evseRepository;
    }

    @GetMapping("/versions")
    public OcpiResponse<List<VersionEntry>> getEmspVersions() {
        String base = properties.publicBaseUrl().replaceAll("/$", "");
        return OcpiResponse.ok(List.of(new VersionEntry("2.2.1", base + "/ocpi/emsp/2.2.1")));
    }

    @GetMapping("/2.2.1")
    public OcpiResponse<VersionDetails> getEmspVersionDetails() {
        String base = properties.publicBaseUrl().replaceAll("/$", "");
        return OcpiResponse.ok(new VersionDetails("2.2.1", List.of(
                new EndpointInfo("credentials", "SENDER", base + "/ocpi/emsp/2.2.1/credentials"),
                new EndpointInfo("locations", "RECEIVER", base + "/ocpi/emsp/2.2.1/locations"),
                new EndpointInfo("tariffs", "RECEIVER", base + "/ocpi/emsp/2.2.1/tariffs")
        )));
    }

    // --- Credentials: the partner registers with us, rotates its token, or leaves ---

    @GetMapping("/2.2.1/credentials")
    public OcpiResponse<Credentials> getCredentials(HttpServletRequest request) {
        return OcpiResponse.ok(credentialService.currentCredentials(resolveAuthenticatedProvider(request)));
    }

    @PostMapping("/2.2.1/credentials")
    public OcpiResponse<Credentials> register(HttpServletRequest request, @RequestBody Credentials theirs) {
        return OcpiResponse.ok(credentialService.acceptRegistration(resolveAuthenticatedProvider(request), theirs, false));
    }

    @PutMapping("/2.2.1/credentials")
    public OcpiResponse<Credentials> updateRegistration(HttpServletRequest request, @RequestBody Credentials theirs) {
        return OcpiResponse.ok(credentialService.acceptRegistration(resolveAuthenticatedProvider(request), theirs, true));
    }

    @DeleteMapping("/2.2.1/credentials")
    public OcpiResponse<Void> unregister(HttpServletRequest request) {
        ChargingProviderEntity provider = resolveAuthenticatedProvider(request);
        if (!credentialService.isConnected(provider)) {
            throw new ResponseStatusException(HttpStatus.METHOD_NOT_ALLOWED, "Not registered");
        }
        credentialService.revoke(provider, IntegrationStatus.PENDING);
        return OcpiResponse.ok(null);
    }

    // --- Locations: PUT replaces an object, PATCH changes only the fields it contains ---

    @PutMapping("/2.2.1/locations/{countryCode}/{partyId}/{locationId}")
    public OcpiResponse<Void> putLocation(
            HttpServletRequest request, @PathVariable String countryCode, @PathVariable String partyId,
            @PathVariable String locationId, @RequestBody Location body) {
        return receive(request, countryCode, partyId, (provider, source) ->
                locationService.upsertLocation(provider, withId(body, countryCode, partyId, locationId), source, false));
    }

    @PatchMapping("/2.2.1/locations/{countryCode}/{partyId}/{locationId}")
    public OcpiResponse<Void> patchLocation(
            HttpServletRequest request, @PathVariable String countryCode, @PathVariable String partyId,
            @PathVariable String locationId, @RequestBody Location body) {
        return receive(request, countryCode, partyId, (provider, source) -> {
            requireStation(provider, locationId);
            locationService.upsertLocation(provider, withId(body, countryCode, partyId, locationId), source, true);
        });
    }

    @PutMapping("/2.2.1/locations/{countryCode}/{partyId}/{locationId}/{evseUid}")
    public OcpiResponse<Void> putEvse(
            HttpServletRequest request, @PathVariable String countryCode, @PathVariable String partyId,
            @PathVariable String locationId, @PathVariable String evseUid, @RequestBody Evse body) {
        return receiveEvse(request, countryCode, partyId, locationId, evseUid, body, false);
    }

    @PatchMapping("/2.2.1/locations/{countryCode}/{partyId}/{locationId}/{evseUid}")
    public OcpiResponse<Void> patchEvse(
            HttpServletRequest request, @PathVariable String countryCode, @PathVariable String partyId,
            @PathVariable String locationId, @PathVariable String evseUid, @RequestBody Evse body) {
        return receiveEvse(request, countryCode, partyId, locationId, evseUid, body, true);
    }

    @PutMapping("/2.2.1/locations/{countryCode}/{partyId}/{locationId}/{evseUid}/{connectorId}")
    public OcpiResponse<Void> putConnector(
            HttpServletRequest request, @PathVariable String countryCode, @PathVariable String partyId,
            @PathVariable String locationId, @PathVariable String evseUid, @PathVariable String connectorId,
            @RequestBody Connector body) {
        return receiveConnector(request, countryCode, partyId, locationId, evseUid, connectorId, body, false);
    }

    @PatchMapping("/2.2.1/locations/{countryCode}/{partyId}/{locationId}/{evseUid}/{connectorId}")
    public OcpiResponse<Void> patchConnector(
            HttpServletRequest request, @PathVariable String countryCode, @PathVariable String partyId,
            @PathVariable String locationId, @PathVariable String evseUid, @PathVariable String connectorId,
            @RequestBody Connector body) {
        return receiveConnector(request, countryCode, partyId, locationId, evseUid, connectorId, body, true);
    }

    // --- Tariffs ---

    @PutMapping("/2.2.1/tariffs/{countryCode}/{partyId}/{tariffId}")
    public OcpiResponse<Void> putTariff(
            HttpServletRequest request, @PathVariable String countryCode, @PathVariable String partyId,
            @PathVariable String tariffId, @RequestBody Tariff body) {
        return receive(request, countryCode, partyId, (provider, source) -> {
            if (!tariffId.equals(body.id()) || tariffService.persistTariffs(provider, List.of(body)) == 0) {
                throw new IllegalArgumentException("Tariff needs a currency and an id that matches the URL");
            }
        });
    }

    @DeleteMapping("/2.2.1/tariffs/{countryCode}/{partyId}/{tariffId}")
    public OcpiResponse<Void> deleteTariff(
            HttpServletRequest request, @PathVariable String countryCode, @PathVariable String partyId,
            @PathVariable String tariffId) {
        return receive(request, countryCode, partyId, (provider, source) ->
                tariffService.deleteTariff(provider, tariffId));
    }

    private OcpiResponse<Void> receiveEvse(
            HttpServletRequest request, String countryCode, String partyId, String locationId, String evseUid,
            Evse body, boolean partial) {
        return receive(request, countryCode, partyId, (provider, source) -> evseService.upsertSingleEvse(
                requireStation(provider, locationId),
                new Evse(evseUid, body.evseId(), body.status(), body.capabilities(), body.connectors(),
                        body.floorLevel(), body.physicalReference(), body.lastUpdated()),
                source, partial));
    }

    private OcpiResponse<Void> receiveConnector(
            HttpServletRequest request, String countryCode, String partyId, String locationId, String evseUid,
            String connectorId, Connector body, boolean partial) {
        return receive(request, countryCode, partyId, (provider, source) -> {
            ChargingEvseEntity evse = evseRepository
                    .findByStationIdAndOcpiEvseUid(requireStation(provider, locationId).getId(), evseUid)
                    .orElseThrow(() -> new EntityNotFoundException("EVSE not known: " + evseUid));
            connectorService.upsertConnector(evse, new Connector(connectorId, body.standard(), body.format(),
                    body.powerType(), body.maxVoltage(), body.maxAmperage(), body.maxElectricPower(),
                    body.tariffIds(), body.termsAndConditions(), body.lastUpdated()), partial);
            evseService.touch(evse, body.lastUpdated());
        });
    }

    private OcpiResponse<Void> receive(
            HttpServletRequest request, String countryCode, String partyId,
            BiConsumer<ChargingProviderEntity, DataSourceType> action) {
        ChargingProviderEntity provider = resolveAuthenticatedProvider(request);
        if (!provider.getCountryCode().equalsIgnoreCase(countryCode) || !provider.getPartyId().equalsIgnoreCase(partyId)) {
            throw new IllegalArgumentException("Your token is for " + provider.getCountryCode() + "-"
                    + provider.getPartyId() + ", not " + countryCode + "-" + partyId);
        }
        var audit = syncAuditLogger.start(provider, SyncType.PUSH_WEBHOOK);
        try {
            action.accept(provider, provider.isSimulated() ? DataSourceType.SIMULATED : DataSourceType.OCPI_PUSH);
            syncAuditLogger.complete(audit, SyncStatus.SUCCESS, 1, 200, null);
            return OcpiResponse.ok(null);
        } catch (RuntimeException ex) {
            syncAuditLogger.complete(audit, SyncStatus.FAILED, 0, null, ex.getMessage());
            throw ex;
        }
    }

    private ChargingStationEntity requireStation(ChargingProviderEntity provider, String locationId) {
        return stationRepository.findByProviderIdAndOcpiLocationId(provider.getId(), locationId)
                .orElseThrow(() -> new EntityNotFoundException("Location not known: " + locationId));
    }

    private static Location withId(Location l, String countryCode, String partyId, String locationId) {
        return new Location(countryCode, partyId, locationId, l.publish(), l.name(), l.address(), l.city(),
                l.postalCode(), l.state(), l.country(), l.coordinates(), l.evses(), l.operator(), l.timeZone(),
                l.openingTimes(), l.lastUpdated());
    }

    private ChargingProviderEntity resolveAuthenticatedProvider(HttpServletRequest request) {
        UUID providerId = (UUID) request.getAttribute(OcpiAuthenticationFilter.ATTR_PROVIDER_ID);
        return providerRepository.findById(providerId)
                .orElseThrow(() -> new EntityNotFoundException("Provider not found"));
    }
}
