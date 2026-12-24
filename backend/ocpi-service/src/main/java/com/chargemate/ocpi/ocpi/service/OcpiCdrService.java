package com.chargemate.ocpi.ocpi.service;

import com.chargemate.ocpi.domain.entity.ChargingCdrEntity;
import com.chargemate.ocpi.domain.entity.ChargingEvseEntity;
import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.ocpi.dto.OcpiCdrDto;
import com.chargemate.ocpi.repository.ChargingCdrRepository;
import com.chargemate.ocpi.repository.ChargingEvseRepository;
import com.chargemate.ocpi.repository.ChargingStationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Phase B.6: Persists OCPI 2.2.1 Charge Detail Records (CDRs) for post-session cost/duration analytics.
 */
@Service
public class OcpiCdrService {

    private final ChargingCdrRepository cdrRepository;
    private final ChargingStationRepository stationRepository;
    private final ChargingEvseRepository evseRepository;
    private final ObjectMapper objectMapper;

    public OcpiCdrService(
            ChargingCdrRepository cdrRepository,
            ChargingStationRepository stationRepository,
            ChargingEvseRepository evseRepository,
            ObjectMapper objectMapper
    ) {
        this.cdrRepository = cdrRepository;
        this.stationRepository = stationRepository;
        this.evseRepository = evseRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public int persistCdrs(ChargingProviderEntity provider, List<OcpiCdrDto> cdrs) {
        if (cdrs == null || cdrs.isEmpty()) {
            return 0;
        }
        int processed = 0;
        for (OcpiCdrDto dto : cdrs) {
            if (dto.id() == null || dto.startDateTime() == null || dto.endDateTime() == null) continue;

            ChargingCdrEntity entity = cdrRepository
                    .findByProviderIdAndOcpiCdrId(provider.getId(), dto.id())
                    .orElseGet(() -> {
                        ChargingCdrEntity c = new ChargingCdrEntity();
                        c.setProvider(provider);
                        c.setOcpiCdrId(dto.id());
                        return c;
                    });

            entity.setEvse(resolveEvse(provider, dto));
            entity.setStartDateTime(dto.startDateTime());
            entity.setEndDateTime(dto.endDateTime());
            entity.setTotalEnergyKwh(dto.totalEnergy() != null ? dto.totalEnergy() : BigDecimal.ZERO);
            entity.setTotalTimeHours(dto.totalTime() != null ? dto.totalTime() : BigDecimal.ZERO);
            entity.setTotalParkingTimeHours(dto.totalParkingTime());
            entity.setCurrency(dto.currency() != null ? dto.currency() : "INR");
            if (dto.totalCost() != null) {
                BigDecimal cost = dto.totalCost().inclVat() != null ? dto.totalCost().inclVat() : dto.totalCost().exclVat();
                entity.setTotalCostInclVat(cost != null ? cost : BigDecimal.ZERO);
            }
            entity.setLastUpdated(dto.lastUpdated() != null ? dto.lastUpdated() : Instant.now());
            try {
                entity.setCdrJson(objectMapper.writeValueAsString(dto));
            } catch (Exception e) {
                entity.setCdrJson("{}");
            }

            cdrRepository.save(entity);
            processed++;
        }
        return processed;
    }

    private ChargingEvseEntity resolveEvse(ChargingProviderEntity provider, OcpiCdrDto dto) {
        if (dto.cdrLocation() == null || dto.cdrLocation().id() == null || dto.cdrLocation().evseUid() == null) {
            return null;
        }
        return stationRepository.findByProviderIdAndOcpiLocationId(provider.getId(), dto.cdrLocation().id())
                .flatMap(station -> evseRepository.findByStationIdAndOcpiEvseUid(station.getId(), dto.cdrLocation().evseUid()))
                .orElse(null);
    }
}
