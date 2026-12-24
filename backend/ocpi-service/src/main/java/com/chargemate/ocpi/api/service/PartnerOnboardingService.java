package com.chargemate.ocpi.api.service;

import com.chargemate.ocpi.api.dto.ChargeMateApiDtos.*;
import com.chargemate.ocpi.config.OcpiProperties;
import com.chargemate.ocpi.domain.entity.*;
import com.chargemate.ocpi.domain.enums.EvseStatus;
import com.chargemate.ocpi.domain.enums.IntegrationStatus;
import com.chargemate.ocpi.domain.enums.SyncStatus;
import com.chargemate.ocpi.domain.enums.SyncType;
import com.chargemate.ocpi.ocpi.service.OcpiCredentialService;
import com.chargemate.ocpi.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Takes a partner from a new record to live: connect, sync while hidden, check the data, then activate.
 */
@Service
public class PartnerOnboardingService {

    private final OcpiCredentialService credentialService;
    private final ChargingProviderRepository providerRepository;
    private final ChargingStationRepository stationRepository;
    private final ChargingEvseRepository evseRepository;
    private final ChargingConnectorRepository connectorRepository;
    private final StationTariffRepository tariffRepository;
    private final ProviderSyncLogRepository syncLogRepository;
    private final OcpiProperties properties;

    public PartnerOnboardingService(
            OcpiCredentialService credentialService,
            ChargingProviderRepository providerRepository,
            ChargingStationRepository stationRepository,
            ChargingEvseRepository evseRepository,
            ChargingConnectorRepository connectorRepository,
            StationTariffRepository tariffRepository,
            ProviderSyncLogRepository syncLogRepository,
            OcpiProperties properties
    ) {
        this.credentialService = credentialService;
        this.providerRepository = providerRepository;
        this.stationRepository = stationRepository;
        this.evseRepository = evseRepository;
        this.connectorRepository = connectorRepository;
        this.tariffRepository = tariffRepository;
        this.syncLogRepository = syncLogRepository;
        this.properties = properties;
    }

    public RegistrationTokenResponse issueRegistrationToken(ChargingProviderEntity provider) {
        String token = credentialService.issueRegistrationToken(provider);
        if (provider.getIntegrationStatus() == IntegrationStatus.DISABLED) {
            provider.setIntegrationStatus(IntegrationStatus.PENDING);
            providerRepository.save(provider);
        }
        return new RegistrationTokenResponse(token, credentialService.versionsUrl(),
                properties.partyId(), properties.countryCode());
    }

    public ChargingProviderEntity activate(ChargingProviderEntity provider) {
        ReadinessResponse readiness = readiness(provider);
        if (!readiness.readyToActivate()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Not ready: " + String.join("; ", readiness.blockers()));
        }
        if (!provider.getIntegrationStatus().isLive()) {
            provider.setIntegrationStatus(provider.isSimulated() ? IntegrationStatus.SIMULATED : IntegrationStatus.ACTIVE);
        }
        return providerRepository.save(provider);
    }

    public ChargingProviderEntity disable(ChargingProviderEntity provider) {
        credentialService.revoke(provider, IntegrationStatus.DISABLED);
        return provider;
    }

    public ReadinessResponse readiness(ChargingProviderEntity provider) {
        List<ChargingStationEntity> stations = stationRepository.findByProviderId(provider.getId());
        List<ChargingStationEntity> published = stations.stream().filter(ChargingStationEntity::isPublishAllowed).toList();
        List<ChargingEvseEntity> evses = published.isEmpty() ? List.of()
                : evseRepository.findByStationIdIn(published.stream().map(ChargingStationEntity::getId).toList())
                        .stream().filter(e -> !"REMOVED".equals(e.getOcpiRawStatus())).toList();
        List<ChargingConnectorEntity> connectors = evses.isEmpty() ? List.of()
                : connectorRepository.findByEvseIdIn(evses.stream().map(ChargingEvseEntity::getId).toList());
        Set<String> priced = tariffRepository.findByProviderId(provider.getId()).stream()
                .filter(t -> t.getEnergyPricePerKwh() != null || t.getTariffJson().contains("\"TIME\""))
                .map(StationTariffEntity::getOcpiTariffId).collect(Collectors.toSet());

        int knownStatus = (int) evses.stream().filter(e -> e.getEvseStatus() != EvseStatus.UNKNOWN).count();
        int withPrice = (int) connectors.stream().filter(c -> c.getAllTariffIds().stream().anyMatch(priced::contains)).count();
        var lastPush = syncLogRepository.findFirstByProviderIdAndSyncTypeAndSyncStatusOrderByStartedAtDesc(
                provider.getId(), SyncType.PUSH_WEBHOOK, SyncStatus.SUCCESS).map(ProviderSyncLogEntity::getStartedAt).orElse(null);

        List<String> blockers = new ArrayList<>();
        if (!credentialService.isConnected(provider)) blockers.add("the credentials exchange has not been completed");
        if (provider.getLastSyncAt() == null) blockers.add("no sync has succeeded yet");
        if (published.isEmpty()) blockers.add("the partner has sent no location it allows to be published");
        else if (knownStatus == 0) blockers.add("no charging bay has a known status, so there is no live availability");

        List<String> warnings = new ArrayList<>();
        if (!provider.isSupportsTariffs()) warnings.add("the partner offers no tariffs module, so no prices will show");
        else if (withPrice < connectors.size()) {
            warnings.add(connectors.size() - withPrice + " of " + connectors.size() + " connectors have no price");
        }
        if (knownStatus > 0 && knownStatus < evses.size()) {
            warnings.add(evses.size() - knownStatus + " of " + evses.size() + " bays report an unknown status");
        }
        if (stations.size() > published.size()) {
            warnings.add(stations.size() - published.size() + " locations are not to be published and stay hidden");
        }
        if (lastPush == null) {
            warnings.add("the partner has not pushed an update yet, so changes arrive only every "
                    + provider.getSyncIntervalSeconds() + " seconds");
        }
        return new ReadinessResponse(provider.getId(), provider.getIntegrationStatus(), blockers.isEmpty(),
                blockers, warnings, stations.size(), published.size(), evses.size(), knownStatus,
                connectors.size(), withPrice, provider.getLastSyncAt(), lastPush);
    }
}
