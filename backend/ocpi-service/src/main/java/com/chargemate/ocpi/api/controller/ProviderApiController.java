package com.chargemate.ocpi.api.controller;

import com.chargemate.ocpi.api.dto.ChargeMateApiDtos.*;
import com.chargemate.ocpi.api.service.PartnerOnboardingService;
import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.enums.IntegrationStatus;
import com.chargemate.ocpi.domain.enums.ProviderAdapterType;
import com.chargemate.ocpi.ocpi.adapter.ProviderRegistry;
import com.chargemate.ocpi.ocpi.service.AvailabilitySyncService;
import com.chargemate.ocpi.repository.ChargingProviderRepository;
import com.chargemate.ocpi.repository.ProviderSyncLogRepository;
import com.chargemate.ocpi.security.PartnerUrlPolicy;
import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Provider status and admin management endpoints.
 * Only the list of live partners is public; everything else requires X-Admin-Key. See PARTNER_ONBOARDING.md.
 */
@RestController
@RequestMapping("/api/providers")
public class ProviderApiController {

    private final ChargingProviderRepository providerRepository;
    private final ProviderSyncLogRepository syncLogRepository;
    private final ProviderRegistry providerRegistry;
    private final AvailabilitySyncService syncService;
    private final PartnerOnboardingService onboardingService;
    private final PartnerUrlPolicy urlPolicy;

    public ProviderApiController(
            ChargingProviderRepository providerRepository,
            ProviderSyncLogRepository syncLogRepository,
            ProviderRegistry providerRegistry,
            AvailabilitySyncService syncService,
            PartnerOnboardingService onboardingService,
            PartnerUrlPolicy urlPolicy
    ) {
        this.providerRepository = providerRepository;
        this.syncLogRepository = syncLogRepository;
        this.providerRegistry = providerRegistry;
        this.syncService = syncService;
        this.onboardingService = onboardingService;
        this.urlPolicy = urlPolicy;
    }

    @GetMapping
    public List<PublicProviderDto> listProviders() {
        return providerRepository.findByIntegrationStatusIn(
                        List.of(IntegrationStatus.ACTIVE, IntegrationStatus.DEGRADED, IntegrationStatus.SIMULATED))
                .stream()
                .map(p -> new PublicProviderDto(p.getId(), p.getProviderName(), p.getAdapterType(), p.getCountryCode(),
                        p.getPartyId(), p.getOcpiVersion(), p.getIntegrationStatus(), p.getSyncIntervalSeconds(),
                        p.isSimulated(), p.isSupportsTariffs(), p.isSupportsSessions(), p.isSupportsCdrs(),
                        p.getLastSyncAt()))
                .toList();
    }

    /** Every partner in any state, including those not yet shown to drivers. */
    @GetMapping("/all")
    public List<ProviderDto> listAllProviders() {
        return providerRepository.findAll().stream().map(this::toDto).toList();
    }

    @GetMapping("/{id}/readiness")
    public ReadinessResponse readiness(@PathVariable UUID id) {
        return onboardingService.readiness(find(id));
    }

    /** For a partner that starts the connection from its side. */
    @PostMapping("/{id}/registration-token")
    public RegistrationTokenResponse issueRegistrationToken(@PathVariable UUID id) {
        return onboardingService.issueRegistrationToken(find(id));
    }

    /** Shows the partner's stations to drivers. */
    @PostMapping("/{id}/activate")
    public ProviderDto activate(@PathVariable UUID id) {
        return toDto(onboardingService.activate(find(id)));
    }

    /** Hides the partner's stations and revokes both sides' tokens. */
    @PostMapping("/{id}/disable")
    public ProviderDto disable(@PathVariable UUID id) {
        return toDto(onboardingService.disable(find(id)));
    }

    private ChargingProviderEntity find(UUID id) {
        return providerRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Provider not found: " + id));
    }

    @GetMapping("/{id}/sync-status")
    public ProviderSyncStatusResponse getSyncStatus(@PathVariable UUID id) {
        ChargingProviderEntity provider = find(id);
        List<SyncLogDto> logs = syncLogRepository.findTop20ByProviderIdOrderByStartedAtDesc(id)
                .stream()
                .map(l -> new SyncLogDto(
                        l.getId(),
                        l.getSyncType().name(),
                        l.getSyncStatus().name(),
                        l.getRecordsProcessed(),
                        l.getHttpStatus(),
                        l.getErrorMessage(),
                        l.getStartedAt(),
                        l.getCompletedAt()
                ))
                .toList();
        return new ProviderSyncStatusResponse(toDto(provider), logs);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProviderDto createProvider(@Valid @RequestBody CreateProviderRequest req) {
        String baseUrl = req.baseUrl() == null ? "" : req.baseUrl().trim();
        String versionsUrl = req.versionsUrl() == null || req.versionsUrl().isBlank() ? null : req.versionsUrl().trim();
        for (String url : new String[]{baseUrl, versionsUrl}) {
            if (url == null || url.isEmpty()) continue; // a partner that registers with us sends its URL then
            urlPolicy.problemWith(url).ifPresent(problem -> {
                throw new IllegalArgumentException(url + " " + problem);
            });
        }
        ChargingProviderEntity p = new ChargingProviderEntity();
        p.setProviderName(req.providerName().trim());
        p.setAdapterType(req.adapterType());
        p.setCountryCode(req.countryCode().trim().toUpperCase(Locale.ROOT));
        p.setPartyId(req.partyId().trim().toUpperCase(Locale.ROOT));
        p.setBaseUrl(baseUrl);
        p.setVersionsUrl(versionsUrl);
        p.setSyncIntervalSeconds(req.syncIntervalSeconds() != null ? req.syncIntervalSeconds() : 240);
        p.setRateLimitRpm(req.rateLimitRpm() != null ? req.rateLimitRpm() : 60);
        boolean isSim = Boolean.TRUE.equals(req.simulated()) || req.adapterType() == ProviderAdapterType.MOCK_CPO;
        p.setSimulated(isSim);
        p.setIntegrationStatus(isSim ? IntegrationStatus.SIMULATED : IntegrationStatus.PENDING);

        return toDto(providerRepository.save(p));
    }

    @PostMapping("/{id}/credentials")
    public Map<String, Object> registerCredentials(
            @PathVariable UUID id,
            @Valid @RequestBody RegisterCredentialsRequest req
    ) {
        ChargingProviderEntity provider = find(id);
        if (provider.getBaseUrl().isBlank() && provider.getVersionsUrl() == null) {
            throw new IllegalArgumentException("Add the partner's versionsUrl first, or use registration-token");
        }
        providerRegistry.resolve(provider.getAdapterType()).registerCredentials(provider, req.tokenA());
        return Map.of(
                "providerId", provider.getId(),
                "status", provider.getIntegrationStatus().name(),
                "ocpiVersion", provider.getOcpiVersion(),
                "message", "OCPI credentials registered and encrypted securely"
        );
    }

    @PostMapping("/{id}/sync")
    public Map<String, Object> triggerSync(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "false") boolean full
    ) {
        int recordsProcessed = syncService.syncProvider(id, full);
        return Map.of(
                "providerId", id,
                "fullSync", full,
                "recordsProcessed", recordsProcessed
        );
    }

    private ProviderDto toDto(ChargingProviderEntity p) {
        return new ProviderDto(
                p.getId(),
                p.getProviderName(),
                p.getAdapterType(),
                p.getCountryCode(),
                p.getPartyId(),
                p.getBaseUrl(),
                p.getOcpiVersion(),
                p.getIntegrationStatus(),
                p.getSyncIntervalSeconds(),
                p.getRateLimitRpm(),
                p.isSimulated(),
                p.isSupportsTariffs(),
                p.isSupportsSessions(),
                p.isSupportsCdrs(),
                p.getLastSyncAt()
        );
    }
}
