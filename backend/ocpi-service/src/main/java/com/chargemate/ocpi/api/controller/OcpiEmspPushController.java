package com.chargemate.ocpi.api.controller;

import com.chargemate.ocpi.config.OcpiProperties;
import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.entity.ChargingStationEntity;
import com.chargemate.ocpi.domain.enums.DataSourceType;
import com.chargemate.ocpi.domain.enums.SyncStatus;
import com.chargemate.ocpi.domain.enums.SyncType;
import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.Evse;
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
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Inbound OCPI 2.2.1 eMSP receiver interface allowing connected CPOs to push
 * real-time location and EVSE status updates via webhooks.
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

    public OcpiEmspPushController(
            OcpiProperties properties,
            ChargingProviderRepository providerRepository,
            ChargingStationRepository stationRepository,
            OcpiLocationService locationService,
            OcpiEvseService evseService,
            SyncAuditLogger syncAuditLogger
    ) {
        this.properties = properties;
        this.providerRepository = providerRepository;
        this.stationRepository = stationRepository;
        this.locationService = locationService;
        this.evseService = evseService;
        this.syncAuditLogger = syncAuditLogger;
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
                new EndpointInfo("locations", "RECEIVER", base + "/ocpi/emsp/2.2.1/locations")
        )));
    }

    @PutMapping("/2.2.1/locations/{countryCode}/{partyId}/{locationId}")
    public OcpiResponse<Void> pushLocation(
            HttpServletRequest request,
            @PathVariable String countryCode,
            @PathVariable String partyId,
            @PathVariable String locationId,
            @RequestBody Location location
    ) {
        ChargingProviderEntity provider = resolveAuthenticatedProvider(request);
        var audit = syncAuditLogger.start(provider, SyncType.PUSH_WEBHOOK);
        Location normalized = new Location(
                countryCode, partyId, locationId,
                location.publish(), location.name(), location.address(),
                location.city(), location.postalCode(), location.state(), location.country(),
                location.coordinates(), location.evses(), location.operator(),
                location.openingTimes(), location.lastUpdated());
        locationService.upsertLocation(provider, normalized, DataSourceType.OCPI_PUSH);
        syncAuditLogger.complete(audit, SyncStatus.SUCCESS, 1, 200, null);
        return OcpiResponse.ok(null);
    }

    @PutMapping("/2.2.1/locations/{countryCode}/{partyId}/{locationId}/{evseUid}")
    @PatchMapping("/2.2.1/locations/{countryCode}/{partyId}/{locationId}/{evseUid}")
    public OcpiResponse<Void> pushEvseStatus(
            HttpServletRequest request,
            @PathVariable String countryCode,
            @PathVariable String partyId,
            @PathVariable String locationId,
            @PathVariable String evseUid,
            @RequestBody Evse evsePatch
    ) {
        ChargingProviderEntity provider = resolveAuthenticatedProvider(request);
        ChargingStationEntity station = stationRepository
                .findByProviderIdAndOcpiLocationId(provider.getId(), locationId)
                .orElseThrow(() -> new EntityNotFoundException("Location not synced yet: " + locationId));

        Evse normalized = new Evse(
                evseUid,
                evsePatch.evseId(),
                evsePatch.status(),
                evsePatch.capabilities(),
                evsePatch.connectors(),
                evsePatch.floorLevel(),
                evsePatch.physicalReference(),
                evsePatch.lastUpdated());
        var audit = syncAuditLogger.start(provider, SyncType.PUSH_WEBHOOK);
        evseService.upsertSingleEvse(station, normalized, DataSourceType.OCPI_PUSH);
        syncAuditLogger.complete(audit, SyncStatus.SUCCESS, 1, 200, null);
        return OcpiResponse.ok(null);
    }

    private ChargingProviderEntity resolveAuthenticatedProvider(HttpServletRequest request) {
        UUID providerId = (UUID) request.getAttribute(OcpiAuthenticationFilter.ATTR_PROVIDER_ID);
        return providerRepository.findById(providerId)
                .orElseThrow(() -> new EntityNotFoundException("Provider not found"));
    }
}
