package com.chargemate.ocpi.ocpi.service;

import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.domain.entity.StationTariffEntity;
import com.chargemate.ocpi.ocpi.dto.OcpiTariffDto.*;
import com.chargemate.ocpi.repository.StationTariffRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Phase B.4: Normalizes and persists OCPI 2.2.1 Tariffs (energy price, flat fee, parking, and time windows).
 */
@Service
public class OcpiTariffService {

    private final StationTariffRepository tariffRepository;
    private final ObjectMapper objectMapper;

    public OcpiTariffService(StationTariffRepository tariffRepository, ObjectMapper objectMapper) {
        this.tariffRepository = tariffRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public int persistTariffs(ChargingProviderEntity provider, List<Tariff> tariffs) {
        if (tariffs == null || tariffs.isEmpty()) {
            return 0;
        }
        int processed = 0;
        for (Tariff t : tariffs) {
            if (t.id() == null || t.id().isBlank()) continue;
            // A price without a currency cannot be shown, and must not be assumed to be rupees
            if (t.currency() == null || t.currency().length() != 3) continue;

            StationTariffEntity entity = tariffRepository
                    .findByProviderIdAndOcpiTariffId(provider.getId(), t.id())
                    .orElseGet(() -> {
                        StationTariffEntity st = new StationTariffEntity();
                        st.setProvider(provider);
                        st.setOcpiTariffId(t.id());
                        return st;
                    });

            entity.setCurrency(t.currency().toUpperCase(java.util.Locale.ROOT));
            entity.setEnergyPricePerKwh(extractComponentPrice(t, "ENERGY"));
            entity.setFlatFee(extractComponentPrice(t, "FLAT"));
            entity.setParkingFeePerHour(extractComponentPrice(t, "PARKING_TIME"));
            entity.setTimeRestrictionsSummary(summarizeRestrictions(t));
            entity.setLastUpdated(t.lastUpdated() != null ? t.lastUpdated() : Instant.now());
            entity.setSyncedAt(Instant.now());
            try {
                entity.setTariffJson(objectMapper.writeValueAsString(t));
            } catch (Exception e) {
                entity.setTariffJson("{}");
            }

            tariffRepository.save(entity);
            processed++;
        }
        return processed;
    }

    /** Drops prices a complete tariff list no longer contains, so a withdrawn price is never shown. */
    @Transactional
    public void removeTariffsMissingFrom(ChargingProviderEntity provider, List<Tariff> completeList) {
        Set<String> present = completeList.stream().map(Tariff::id).filter(Objects::nonNull).collect(Collectors.toSet());
        tariffRepository.findByProviderId(provider.getId()).stream()
                .filter(t -> !present.contains(t.getOcpiTariffId()))
                .forEach(tariffRepository::delete);
    }

    @Transactional
    public void deleteTariff(ChargingProviderEntity provider, String tariffId) {
        tariffRepository.findByProviderIdAndOcpiTariffId(provider.getId(), tariffId)
                .ifPresentOrElse(tariffRepository::delete, () -> {
                    throw new EntityNotFoundException("Tariff not known: " + tariffId);
                });
    }

    private BigDecimal extractComponentPrice(Tariff tariff, String componentType) {
        if (tariff.elements() == null) return null;
        return tariff.elements().stream()
                .filter(el -> el.priceComponents() != null)
                .flatMap(el -> el.priceComponents().stream())
                .filter(pc -> componentType.equalsIgnoreCase(pc.type()) && pc.price() != null)
                .map(PriceComponent::price)
                .findFirst()
                .orElse(null);
    }

    private String summarizeRestrictions(Tariff tariff) {
        if (tariff.elements() == null) return null;
        String summary = tariff.elements().stream()
                .map(TariffElement::restrictions)
                .filter(Objects::nonNull)
                .map(r -> {
                    StringBuilder sb = new StringBuilder();
                    if (r.startTime() != null && r.endTime() != null) {
                        sb.append(r.startTime()).append("-").append(r.endTime());
                    }
                    if (r.dayOfWeek() != null && !r.dayOfWeek().isEmpty() && r.dayOfWeek().size() < 7) {
                        if (!sb.isEmpty()) sb.append(" ");
                        sb.append(r.dayOfWeek().stream()
                                .map(d -> d.charAt(0) + d.substring(1, 3).toLowerCase(java.util.Locale.ROOT))
                                .collect(Collectors.joining(", ")));
                    }
                    return sb.toString();
                })
                .filter(s -> !s.isBlank())
                .collect(Collectors.joining("; "));
        return summary.isBlank() ? null : summary;
    }
}
