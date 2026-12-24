package com.chargemate.ocpi.ocpi.service;

import com.chargemate.ocpi.domain.entity.ChargingConnectorEntity;
import com.chargemate.ocpi.domain.entity.ChargingEvseEntity;
import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.Connector;
import com.chargemate.ocpi.repository.ChargingConnectorRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Normalizes and persists OCPI Connector hardware specifications under their parent EVSE.
 */
@Service
public class OcpiConnectorService {

    private final ChargingConnectorRepository connectorRepository;

    public OcpiConnectorService(ChargingConnectorRepository connectorRepository) {
        this.connectorRepository = connectorRepository;
    }

    /** Stores an EVSE's complete connector list. An absent or empty list says nothing, so it changes nothing. */
    @Transactional
    public void syncConnectors(ChargingEvseEntity evse, List<Connector> ocpiConnectors) {
        if (ocpiConnectors == null || ocpiConnectors.isEmpty()) {
            return;
        }
        Set<String> present = new HashSet<>();
        for (Connector c : ocpiConnectors) {
            if (c.id() == null || c.id().isBlank()) continue;
            upsertConnector(evse, c, false);
            present.add(c.id());
        }
        connectorRepository.findByEvseId(evse.getId()).stream()
                .filter(existing -> !present.contains(existing.getOcpiConnectorId()))
                .forEach(connectorRepository::delete);
    }

    /**
     * @param partial true for an OCPI PATCH, where a missing field means "unchanged"
     */
    @Transactional
    public void upsertConnector(ChargingEvseEntity evse, Connector c, boolean partial) {
        ChargingConnectorEntity entity = connectorRepository
                .findByEvseIdAndOcpiConnectorId(evse.getId(), c.id())
                .orElse(null);
        if (entity == null) {
            if (partial) throw new EntityNotFoundException("Connector not known: " + c.id());
            entity = new ChargingConnectorEntity();
            entity.setEvse(evse);
            entity.setOcpiConnectorId(c.id());
        }

        if (!partial || c.standard() != null) entity.setConnectorType(normalizeStandard(c.standard()));
        if (!partial || c.format() != null) {
            entity.setFormat("SOCKET".equalsIgnoreCase(c.format()) ? "SOCKET" : "CABLE");
        }
        if (!partial || c.powerType() != null) entity.setPowerType(c.powerType() != null ? c.powerType() : "UNKNOWN");
        if (!partial || c.maxVoltage() != null) entity.setMaxVoltage(c.maxVoltage());
        if (!partial || c.maxAmperage() != null) entity.setMaxAmperage(c.maxAmperage());
        if (!partial || c.maxElectricPower() != null || c.maxVoltage() != null || c.maxAmperage() != null) {
            entity.setMaxElectricPower(resolveMaxElectricPowerWatts(
                    c.maxElectricPower(), entity.getMaxVoltage(), entity.getMaxAmperage(), entity.getPowerType()));
        }
        if (!partial || c.tariffIds() != null) entity.setAllTariffIds(c.tariffIds());
        if (!partial || c.termsAndConditions() != null) entity.setTermsAndConditionsUrl(c.termsAndConditions());
        entity.setLastUpdated(c.lastUpdated() != null ? c.lastUpdated() : Instant.now());
        connectorRepository.save(entity);
    }

    /** OCPI gives AC voltage from line to neutral, so three-phase power is three times volts by amps. */
    static Integer resolveMaxElectricPowerWatts(Integer stated, Integer volts, Integer amps, String powerType) {
        if (stated != null && stated > 0) {
            return stated;
        }
        if (volts == null || amps == null || volts <= 0 || amps <= 0) {
            return null;
        }
        int phases = switch (powerType == null ? "" : powerType) {
            case "AC_3_PHASE" -> 3;
            case "AC_2_PHASE", "AC_2_PHASE_SPLIT" -> 2;
            default -> 1;
        };
        return volts * amps * phases;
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
