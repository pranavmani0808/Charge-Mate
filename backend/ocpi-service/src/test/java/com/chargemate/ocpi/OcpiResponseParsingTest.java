package com.chargemate.ocpi;

import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.Location;
import com.chargemate.ocpi.ocpi.dto.OcpiResponse;
import com.chargemate.ocpi.ocpi.dto.OcpiTariffDto.Tariff;
import com.chargemate.ocpi.ocpi.service.OcpiConnectorService;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JavaType;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class OcpiResponseParsingTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void parsesOcpiLocationEnvelopeWithEvsesAndConnectors() {
        String json = """
                {
                  "status_code": 1000,
                  "status_message": "Success",
                  "timestamp": "2026-12-01T09:00:00Z",
                  "data": [
                    {
                      "country_code": "IN",
                      "party_id": "XYZ",
                      "id": "LOC-001",
                      "publish": true,
                      "name": "Trichy Bypass Hub",
                      "address": "NH 38, Trichy",
                      "city": "Tiruchirappalli",
                      "country": "IND",
                      "coordinates": { "latitude": "10.7905", "longitude": "78.7047" },
                      "evses": [
                        {
                          "uid": "EVSE-1",
                          "status": "AVAILABLE",
                          "connectors": [
                            {
                              "id": "1",
                              "standard": "IEC_62196_T2_COMBO",
                              "format": "CABLE",
                              "power_type": "DC",
                              "max_voltage": 800,
                              "max_amperage": 150,
                              "max_electric_power": 120000,
                              "tariff_ids": ["T-DC-120"]
                            }
                          ]
                        }
                      ],
                      "last_updated": "2026-12-01T08:59:00Z"
                    }
                  ]
                }
                """;

        JavaType listType = objectMapper.getTypeFactory().constructCollectionType(List.class, Location.class);
        JavaType envelopeType = objectMapper.getTypeFactory().constructParametricType(OcpiResponse.class, listType);
        OcpiResponse<List<Location>> parsed = objectMapper.readValue(json, envelopeType);

        assertThat(parsed.isSuccess()).isTrue();
        assertThat(parsed.data()).hasSize(1);
        Location loc = parsed.data().getFirst();
        assertThat(loc.id()).isEqualTo("LOC-001");
        assertThat(loc.coordinates().latitude()).isEqualTo("10.7905");
        assertThat(loc.evses()).hasSize(1);
        assertThat(loc.evses().getFirst().connectors()).hasSize(1);
        assertThat(OcpiConnectorService.normalizeStandard(loc.evses().getFirst().connectors().getFirst().standard()))
                .isEqualTo("CCS2");
    }

    @Test
    void parsesOcpiTariffPayload() {
        String json = """
                {
                  "status_code": 1000,
                  "status_message": "Success",
                  "timestamp": "2026-12-01T09:00:00Z",
                  "data": [
                    {
                      "country_code": "IN",
                      "party_id": "XYZ",
                      "id": "T-DC-120",
                      "currency": "INR",
                      "elements": [
                        {
                          "price_components": [
                            { "type": "ENERGY", "price": 22.00, "vat": 18.0, "step_size": 1 }
                          ],
                          "restrictions": { "start_time": "08:00", "end_time": "22:00" }
                        }
                      ],
                      "last_updated": "2026-12-01T08:00:00Z"
                    }
                  ]
                }
                """;

        JavaType listType = objectMapper.getTypeFactory().constructCollectionType(List.class, Tariff.class);
        JavaType envelopeType = objectMapper.getTypeFactory().constructParametricType(OcpiResponse.class, listType);
        OcpiResponse<List<Tariff>> parsed = objectMapper.readValue(json, envelopeType);

        assertThat(parsed.isSuccess()).isTrue();
        assertThat(parsed.data().getFirst().currency()).isEqualTo("INR");
        assertThat(parsed.data().getFirst().elements().getFirst().priceComponents().getFirst().price())
                .isEqualByComparingTo("22.00");
    }
}
