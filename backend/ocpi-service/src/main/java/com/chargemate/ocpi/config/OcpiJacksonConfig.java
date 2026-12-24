package com.chargemate.ocpi.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.core.JsonParser;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.JacksonModule;
import tools.jackson.databind.deser.std.StdDeserializer;
import tools.jackson.databind.module.SimpleModule;

import java.time.Instant;
import java.time.OffsetDateTime;

/**
 * OCPI DateTime values may leave out the timezone ("2015-06-29T20:39:09"), which means UTC.
 * Jackson's default Instant parsing rejects that form, so one such value would fail a whole page.
 */
@Configuration
public class OcpiJacksonConfig {

    @Bean
    public JacksonModule ocpiDateTimeModule() {
        return dateTimeModule();
    }

    public static JacksonModule dateTimeModule() {
        SimpleModule module = new SimpleModule("ocpi-datetime");
        module.addDeserializer(Instant.class, new StdDeserializer<Instant>(Instant.class) {
            @Override
            public Instant deserialize(JsonParser p, DeserializationContext ctxt) {
                String text = p.getString();
                try {
                    return parse(text);
                } catch (RuntimeException ex) {
                    return (Instant) ctxt.handleWeirdStringValue(Instant.class, text, "not an OCPI DateTime");
                }
            }
        });
        return module;
    }

    public static Instant parse(String value) {
        if (value == null || value.isBlank()) return null;
        String text = value.trim();
        boolean hasZone = text.endsWith("Z") || text.endsWith("z") || text.matches(".*T.*[+-]\\d{2}:?\\d{2}$");
        return OffsetDateTime.parse(hasZone ? text : text + "Z").toInstant();
    }
}
