package com.chargemate.ocpi.api.service;

import com.chargemate.ocpi.config.OcpiJacksonConfig;
import com.chargemate.ocpi.ocpi.dto.OcpiTariffDto.*;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.util.List;

/**
 * Works out what an OCPI tariff costs at a given moment.
 *
 * A tariff is an ordered list of elements, each with optional restrictions. For each kind of charge the first
 * element whose restrictions match applies. Restrictions on energy, power, current or duration depend on the
 * driver's session, so they cannot be decided here: those prices are reported as varying instead.
 */
public final class TariffPricing {

    private static final ObjectMapper MAPPER = JsonMapper.builder()
            .addModule(OcpiJacksonConfig.dateTimeModule()).build();
    public static final ZoneId DEFAULT_ZONE = ZoneId.of("Asia/Kolkata");

    private TariffPricing() {}

    /** @param price excluding VAT, as OCPI states it; vatPercent is null when the partner listed none */
    public record Component(BigDecimal price, BigDecimal vatPercent, boolean varies) {
        public BigDecimal priceInclVat() {
            if (vatPercent == null) return price;
            return price.multiply(BigDecimal.ONE.add(vatPercent.movePointLeft(2))).setScale(4, RoundingMode.HALF_UP);
        }
    }

    public static Tariff parse(String tariffJson) {
        try {
            return MAPPER.readValue(tariffJson, Tariff.class);
        } catch (RuntimeException ex) {
            return null;
        }
    }

    public static ZoneId zone(String timeZone) {
        try {
            return timeZone == null || timeZone.isBlank() ? DEFAULT_ZONE : ZoneId.of(timeZone);
        } catch (DateTimeException ex) {
            return DEFAULT_ZONE;
        }
    }

    public static boolean isValidAt(Tariff tariff, Instant now) {
        return (tariff.startDateTime() == null || !now.isBefore(tariff.startDateTime()))
                && (tariff.endDateTime() == null || now.isBefore(tariff.endDateTime()));
    }

    /** @return the price in force, or null when the tariff does not charge for this right now */
    public static Component current(Tariff tariff, String type, Instant now, ZoneId zone) {
        if (tariff == null || tariff.elements() == null) return null;
        ZonedDateTime local = now.atZone(zone);
        PriceComponent sessionDependent = null;
        for (TariffElement element : tariff.elements()) {
            TariffRestrictions r = element.restrictions();
            if (element.priceComponents() == null || !matchesClock(r, local)) continue;
            PriceComponent match = element.priceComponents().stream()
                    .filter(pc -> type.equalsIgnoreCase(pc.type()) && pc.price() != null)
                    .findFirst().orElse(null);
            if (match == null) continue;
            if (dependsOnSession(r)) {
                if (sessionDependent == null) sessionDependent = match;
                continue;
            }
            return new Component(match.price(), match.vat(), sessionDependent != null);
        }
        return sessionDependent == null ? null
                : new Component(sessionDependent.price(), sessionDependent.vat(), true);
    }

    private static boolean dependsOnSession(TariffRestrictions r) {
        return r != null && (r.minKwh() != null || r.maxKwh() != null || r.minPower() != null || r.maxPower() != null
                || r.minCurrent() != null || r.maxCurrent() != null
                || r.minDuration() != null || r.maxDuration() != null);
    }

    private static boolean matchesClock(TariffRestrictions r, ZonedDateTime local) {
        if (r == null) return true;
        if (r.reservation() != null) return false; // the cost of reserving, not of charging
        try {
            LocalDate date = local.toLocalDate();
            if (r.startDate() != null && date.isBefore(LocalDate.parse(r.startDate()))) return false;
            if (r.endDate() != null && !date.isBefore(LocalDate.parse(r.endDate()))) return false;
            List<String> days = r.dayOfWeek();
            if (days != null && !days.isEmpty() && !days.contains(local.getDayOfWeek().name())) return false;
            LocalTime time = local.toLocalTime();
            LocalTime start = r.startTime() != null ? LocalTime.parse(r.startTime()) : LocalTime.MIN;
            // "24:00" and "00:00" both mean the end of the day here
            LocalTime end = r.endTime() == null || r.endTime().startsWith("24") || r.endTime().equals("00:00")
                    ? null : LocalTime.parse(r.endTime());
            if (end == null) return !time.isBefore(start);
            return start.isBefore(end)
                    ? !time.isBefore(start) && time.isBefore(end)
                    : !time.isBefore(start) || time.isBefore(end);
        } catch (DateTimeException ex) {
            return false; // unreadable restriction: better no price than a wrong one
        }
    }
}
