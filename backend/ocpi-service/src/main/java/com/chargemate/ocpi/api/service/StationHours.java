package com.chargemate.ocpi.api.service;

import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.Hours;
import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.RegularHours;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.time.*;
import java.util.List;
import java.util.stream.Collectors;

/** Opening hours as the partner reports them. Null fields mean the partner did not say. */
public record StationHours(Boolean openNow, String summary) {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();
    private static final StationHours UNKNOWN = new StationHours(null, null);

    static StationHours of(String openingTimesJson, ZoneId zone, Instant now) {
        if (openingTimesJson == null) return UNKNOWN;
        try {
            Hours hours = MAPPER.readValue(openingTimesJson, Hours.class);
            if (Boolean.TRUE.equals(hours.twentyFourSeven())) return new StationHours(true, "24 hours");
            if (hours.regularHours() == null || hours.regularHours().isEmpty()) return UNKNOWN;
            ZonedDateTime local = now.atZone(zone);
            List<RegularHours> today = hours.regularHours().stream()
                    .filter(h -> h.weekday() == local.getDayOfWeek().getValue()).toList();
            if (today.isEmpty()) return new StationHours(false, "Closed today");
            boolean open = today.stream().anyMatch(h -> {
                LocalTime time = local.toLocalTime();
                boolean untilMidnight = h.periodEnd().startsWith("24") || h.periodEnd().equals("00:00");
                return !time.isBefore(LocalTime.parse(h.periodBegin()))
                        && (untilMidnight || time.isBefore(LocalTime.parse(h.periodEnd())));
            });
            return new StationHours(open, "Today " + today.stream()
                    .map(h -> h.periodBegin() + "-" + h.periodEnd()).collect(Collectors.joining(", ")));
        } catch (RuntimeException ex) {
            return UNKNOWN;
        }
    }
}
