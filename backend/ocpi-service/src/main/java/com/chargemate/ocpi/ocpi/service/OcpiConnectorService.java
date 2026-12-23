package com.chargemate.ocpi.ocpi.service;

import com.chargemate.ocpi.domain.entity.ChargingConnectorEntity;
import com.chargemate.ocpi.domain.entity.ChargingEvseEntity;
import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.Connector;
import com.chargemate.ocpi.repository.ChargingConnectorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Normalizes and persists OCPI Connector hardware specifications under their parent EVSE.
 */
@Service
public class OcpiConnectorService {

    private final ChargingConnectorRepository connectorRepository;

    public OcpiConnectorService(ChargingConnectorRepository connectorRepository) {
        this.connectorRepository = connectorRepository;
    }

    @Transactional
    public void syncConnectors(ChargingEvseEntity evse, List<Connector> ocpiConnectors) {
        if (ocpiConnectors == null || ocpiConnectors.isEmpty()) {
            return;
        }
        for (Connector c : ocpiConnectors) {
            if (c.id() == null || c.id().isBlank()) continue;

            ChargingConnectorEntity entity = connectorRepository
                    .findByEvseIdAndOcpiConnectorId(evse.getId(), c.id())
                    .orElseGet(() -> {
                        ChargingConnectorEntity nc = new ChargingConnectorEntity();
                        nc.setEvse(evse);
                        nc.setOcpiConnectorId(c.id());
                        return nc;
                    });

            entity.setConnectorType(normalizeStandard(c.standard()));
            entity.setFormat(c.format() != null ? c.format() : "CABLE");
            entity.setPowerType(c.powerType() != null ? c.powerType() : "AC_3_PHASE");
            entity.setMaxVoltage(c.maxVoltage());
            entity.setMaxAmperage(c.maxAmperage());
            entity.setMaxElectricPower(resolveMaxElectricPowerWatts(c));
            entity.setTariffId(c.tariffIds() != null && !c.tariffIds().isEmpty() ? c.tariffIds().getFirst() : null);
            entity.setTermsAndConditionsUrl(c.termsAndConditions());
            entity.setLastUpdated(c.lastUpdated() != null ? c.lastUpdated() : Instant.now());

            connectorRepository.save(entity);
        }
    }

    private Integer resolveMaxElectricPowerWatts(Connector c) {
        if (c.maxElectricPower() != null && c.maxElectricPower() > 0) {
            return c.maxElectricPower();
        }
        if (c.maxVoltage() != null && c.maxAmperage() != null && c.maxVoltage() > 0 && c.maxAmperage() > 0) {
            return c.maxVoltage() * c.maxAmperage();
        }
        return null;
    }

    public static String normalizeStandard(String ocpiStandard) {
        if (ocpiStandard == null) return "UNKNOWN";
        return switch (ocpiStandard.trim().toUpperCase()) {
            case "IEC_62196_T2_COMBO" -> "CCS2";
            case "IEC_62196_T2" -> "Type 2";
            case "CHADEMO" -> "CHAdeMO";
            case "IEC_62196_T1_COMBO" -> "CCS1";
            case "IEC_60309_2_SINGLE_16", "DOMESTIC_D" -> "Bharat AC-001";
            case "GBT_DC" -> "GB/T DC";
            default -> ocpiStandard;
        };
    }
}
