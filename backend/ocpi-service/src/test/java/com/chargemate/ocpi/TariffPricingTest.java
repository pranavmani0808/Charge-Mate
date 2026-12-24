package com.chargemate.ocpi;

import com.chargemate.ocpi.api.service.TariffPricing;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;

class TariffPricingTest {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private static TariffPricing.Component energyAt(String elements, String utc) {
        var tariff = TariffPricing.parse("{\"id\":\"T\",\"currency\":\"INR\",\"elements\":" + elements + "}");
        return TariffPricing.current(tariff, "ENERGY", Instant.parse(utc), IST);
    }

    @Test
    void picksTheElementInForceInLocalTime() {
        String elements = """
                [{"price_components":[{"type":"ENERGY","price":12}],"restrictions":{"start_time":"22:00","end_time":"06:00"}},
                 {"price_components":[{"type":"ENERGY","price":20,"vat":18}]}]""";
        assertThat(energyAt(elements, "2026-12-01T18:00:00Z").price()).isEqualByComparingTo("12"); // 23:30 IST
        assertThat(energyAt(elements, "2026-12-01T00:00:00Z").price()).isEqualByComparingTo("12"); // 05:30 IST
        assertThat(energyAt(elements, "2026-12-01T06:00:00Z").priceInclVat()).isEqualByComparingTo("23.6"); // 11:30 IST
    }

    @Test
    void givesNoPriceOutsideEveryWindow() {
        assertThat(energyAt("""
                [{"price_components":[{"type":"ENERGY","price":12}],"restrictions":{"start_time":"06:00","end_time":"09:00"}}]""",
                "2026-12-01T06:30:00Z")).isNull(); // 12:00 IST
        assertThat(energyAt("""
                [{"price_components":[{"type":"ENERGY","price":12}],"restrictions":{"day_of_week":["SUNDAY"]}}]""",
                "2026-12-01T06:30:00Z")).isNull(); // a Tuesday
    }

    @Test
    void marksPricesThatDependOnTheSession() {
        var component = energyAt("""
                [{"price_components":[{"type":"ENERGY","price":10}],"restrictions":{"max_power":16}},
                 {"price_components":[{"type":"ENERGY","price":25}]}]""", "2026-12-01T06:30:00Z");
        assertThat(component.price()).isEqualByComparingTo("25");
        assertThat(component.varies()).isTrue();
    }
}
