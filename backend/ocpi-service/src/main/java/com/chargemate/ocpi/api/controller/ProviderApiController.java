package com.chargemate.ocpi.api.controller;

import com.chargemate.ocpi.api.dto.ChargeMateApiDtos.*;
import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.enums.IntegrationStatus;
import com.chargemate.ocpi.domain.enums.ProviderAdapterType;
import com.chargemate.ocpi.ocpi.adapter.ProviderRegistry;
import com.chargemate.ocpi.ocpi.service.AvailabilitySyncService;
import com.chargemate.ocpi.repository.ChargingProviderRepository;
import com.chargemate.ocpi.repository.ProviderSyncLogRepository;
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
 * GET endpoints return public operator status; POST/PUT/DELETE require X-Admin-Key via OcpiAuthenticationFilter.
 */
@RestController
@RequestMapping("/api/providers")
public class ProviderApiController {

    private final ChargingProviderRepository providerRepository;
    private final ProviderSyncLogRepository syncLogRepository;
    private final ProviderRegistry providerRegistry;
    private final AvailabilitySyncService syncService;

    public ProviderApiController(
            ChargingProviderRepository providerRepository,
            ProviderSyncLogRepository syncLogRepository,
            ProviderRegistry providerRegistry,
            AvailabilitySyncService syncService
    ) {
        this.providerRepository = providerRepository;
        this.syncLogRepository = syncLogRepository;
        this.providerRegistry = providerRegistry;
        this.syncService = syncService;
    }

    @GetMapping
    public List<ProviderDto> listProviders() {
        return providerRepository.findByIntegrationStatusNot(IntegrationStatus.DISABLED)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @GetMapping("/{id}/sync-status")
    public ProviderSyncStatusResponse getSyncStatus(@PathVariable UUID id) {
        ChargingProviderEntity provider = providerRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Provider not found: " + id));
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
        ChargingProviderEntity p = new ChargingProviderEntity();
        p.setProviderName(req.providerName().trim());
        p.setAdapterType(req.adapterType());
        p.setCountryCode(req.countryCode().trim().toUpperCase(Locale.ROOT));
        p.setPartyId(req.partyId().trim().toUpperCase(Locale.ROOT));
        p.setBaseUrl(req.baseUrl().trim());
        p.setVersionsUrl(req.versionsUrl() != null ? req.versionsUrl().trim() : null);
        p.setSyncIntervalSeconds(req.syncIntervalSeconds() != null ? req.syncIntervalSeconds() : 300);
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
        ChargingProviderEntity provider = providerRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Provider not found: " + id));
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
