package com.chargemate.ocpi;

import com.chargemate.ocpi.domain.entity.ChargingProviderEntity;
import com.chargemate.ocpi.ocpi.service.AvailabilitySyncService;
import com.chargemate.ocpi.repository.*;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** Takes a partner through the whole path against a stand-in network that follows the OCPI text. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.DEFINED_PORT, properties = {
        "server.port=18099", "chargemate.ocpi.public-base-url=http://localhost:18099"})
@ActiveProfiles("test")
class PartnerOnboardingTest {

    private static final String TARIFF = """
            {"country_code":"IN","party_id":"TST","id":"T1","currency":"INR","type":"AD_HOC_PAYMENT",
             "elements":[{"price_components":[{"type":"ENERGY","price":20.00,"vat":18.0,"step_size":1}]}],
             "last_updated":"2026-12-01T08:00:00"}""";

    @LocalServerPort private int port;
    @Autowired private ChargingProviderRepository providers;
    @Autowired private ChargingStationRepository stations;
    @Autowired private ProviderCredentialRepository credentials;
    @Autowired private AvailabilitySyncService syncService;
    private final JsonMapper json = JsonMapper.builder().build();
    private final HttpClient http = HttpClient.newHttpClient();
    private StrictCpo cpo;

    @BeforeEach
    void setUp() throws Exception {
        cpo = new StrictCpo();
        cpo.tariffs = "[" + TARIFF + "]";
        cpo.locations = "[" + location("L1", "AVAILABLE", "\"T1\"") + "," + location("L2", "CHARGING", "") + "]";
    }

    @AfterEach
    void tearDown() {
        cpo.close();
        // Rows below a provider go first
        for (ChargingProviderEntity p : providers.findAll()) {
            if ("TST".equals(p.getPartyId())) wipe(p.getId());
        }
    }

    @Autowired private org.springframework.jdbc.core.JdbcTemplate jdbc;

    private void wipe(UUID id) {
        jdbc.update("delete from connector_status_history where evse_id in (select e.id from charging_evse e join charging_stations s on s.id=e.station_id where s.provider_id=?)", id);
        jdbc.update("delete from charging_connectors where evse_id in (select e.id from charging_evse e join charging_stations s on s.id=e.station_id where s.provider_id=?)", id);
        jdbc.update("delete from charging_evse where station_id in (select id from charging_stations where provider_id=?)", id);
        for (String t : new String[]{"charging_stations", "station_tariffs", "provider_credentials", "provider_sync_logs"}) {
            jdbc.update("delete from " + t + " where provider_id=?", id);
        }
        jdbc.update("delete from charging_providers where id=?", id);
    }

    @Test
    void weRegisterWithPartnerCheckTheDataAndGoLive() throws Exception {
        String id = createProvider(cpo.base());
        assertThat(admin("POST", "/api/providers/" + id + "/activate", null).statusCode()).isEqualTo(409);

        JsonNode registered = ok(admin("POST", "/api/providers/" + id + "/credentials", "{\"tokenA\":\"" + StrictCpo.TOKEN_A + "\"}"));
        assertThat(registered.path("status").asString()).isEqualTo("REGISTERED");
        assertThat(ok(admin("POST", "/api/providers/" + id + "/sync", null)).path("recordsProcessed").asInt()).isEqualTo(2);

        // Connected and synced, but not shown to anyone yet
        assertThat(nearby("").path("total").asInt()).isZero();
        String hidden = stationId(id, "L1");
        assertThat(open("/api/stations/" + hidden).statusCode()).isEqualTo(404);
        assertThat(open("/api/providers").body()).doesNotContain("Test Network");

        JsonNode readiness = ok(admin("GET", "/api/providers/" + id + "/readiness", null));
        assertThat(readiness.path("readyToActivate").asBoolean()).isTrue();
        assertThat(readiness.path("warnings").toString()).contains("1 of 2 connectors have no price");

        ok(admin("POST", "/api/providers/" + id + "/activate", null));
        JsonNode items = nearby("").path("items");
        assertThat(items).hasSize(2);
        JsonNode first = byLocation(items, "L1");
        assertThat(first.path("availability").path("availableEvses").asInt()).isEqualTo(1);
        // Unchanged since 1 December, but confirmed by the sync a moment ago
        assertThat(first.path("availability").path("freshness").asString()).isEqualTo("FRESH");
        assertThat(first.path("primaryTariff").path("energyPriceInclVat").decimalValue()).isEqualByComparingTo("23.60");
        assertThat(first.path("openingHours").asString()).isEqualTo("24 hours");
        assertThat(first.path("connectorGroups").path(0).path("maxPowerKw").decimalValue()).isEqualByComparingTo("60");

        // The second station has no tariff of its own, so it must not borrow the partner's other one
        assertThat(byLocation(items, "L2").has("primaryTariff")).isFalse();

        // Nothing in the public list points at the partner's server
        assertThat(open("/api/providers").body()).contains("Test Network").doesNotContain(cpo.base());

        ok(admin("POST", "/api/providers/" + id + "/disable", null));
        assertThat(nearby("").path("total").asInt()).isZero();
        assertThat(push("PATCH", "L1/E1", "{\"status\":\"CHARGING\"}").statusCode()).isEqualTo(401);
    }

    @Test
    void partnerRegistersWithUsUsingATokenWeIssued() throws Exception {
        String id = createProvider(null);
        JsonNode issued = ok(admin("POST", "/api/providers/" + id + "/registration-token", null));
        cpo.chargeMateToken = issued.path("token").asString();
        String us = "http://localhost:" + port + "/ocpi/emsp/2.2.1";

        // Before registering, the token opens the handshake and nothing else
        assertThat(cpo.call("GET", issued.path("versionsUrl").asString(), null).statusCode()).isEqualTo(200);
        assertThat(cpo.call("PUT", us + "/tariffs/IN/TST/T1", TARIFF).statusCode()).isEqualTo(401);
        assertThat(cpo.call("PUT", us + "/credentials", cpo.credentials("x")).statusCode()).isEqualTo(405);

        // A platform that says it is someone else is refused
        cpo.partyId = "XXX";
        assertThat(cpo.call("POST", us + "/credentials", cpo.credentials(StrictCpo.TOKEN_A)).statusCode()).isEqualTo(400);
        cpo.partyId = "TST";

        // A token that does not work on their side is reported with OCPI status 3001
        assertThat(json.readTree(cpo.call("POST", us + "/credentials", cpo.credentials("wrong")).body())
                .path("status_code").asInt()).isEqualTo(3001);

        JsonNode answer = ok(cpo.call("POST", us + "/credentials", cpo.credentials(StrictCpo.TOKEN_A)));
        assertThat(answer.path("status_code").asInt()).isEqualTo(1000);
        String oldToken = cpo.chargeMateToken;
        cpo.chargeMateToken = answer.path("data").path("token").asString();
        assertThat(cpo.chargeMateToken).isNotEqualTo(oldToken);
        assertThat(cpo.call("POST", us + "/credentials", cpo.credentials(StrictCpo.TOKEN_A)).statusCode()).isEqualTo(405);

        assertThat(syncService.syncProvider(UUID.fromString(id), false)).isEqualTo(2);
        ok(admin("POST", "/api/providers/" + id + "/activate", null));

        // Rotating the token keeps the partner live
        cpo.acceptedToken = "rotated";
        JsonNode rotated = ok(cpo.call("PUT", us + "/credentials", cpo.credentials("rotated")));
        cpo.chargeMateToken = rotated.path("data").path("token").asString();
        assertThat(syncService.syncProvider(UUID.fromString(id), true)).isEqualTo(2);
        assertThat(nearby("").path("total").asInt()).isEqualTo(2);

        assertThat(cpo.call("DELETE", us + "/credentials", null).statusCode()).isEqualTo(200);
        assertThat(nearby("").path("total").asInt()).isZero();
    }

    @Test
    void pushesUpdateOnlyWhatTheyContain() throws Exception {
        String id = goLive();

        assertThat(push("PATCH", "L1/E1", "{\"status\":\"CHARGING\",\"last_updated\":\"" + at(0) + "\"}").statusCode()).isEqualTo(200);
        JsonNode station = ok(open("/api/stations/" + stationId(id, "L1")));
        assertThat(station.path("station").path("availability").path("availableEvses").asInt()).isZero();
        assertThat(station.path("evses").path(0).path("physicalReference").asString()).isEqualTo("Bay 1");
        assertThat(station.path("evses").path(0).path("connectors")).hasSize(1);
        assertThat(station.path("station").path("primaryTariff").path("energyPriceInclVat").decimalValue()).isEqualByComparingTo("23.60");

        // An older message that arrives late, and a poll with old data, must not undo it
        push("PATCH", "L1/E1", "{\"status\":\"AVAILABLE\",\"last_updated\":\"" + at(-60) + "\"}");
        syncService.syncProvider(UUID.fromString(id), true);
        assertThat(availability(id, "L1").path("occupiedEvses").asInt()).isEqualTo(1);

        // New price
        assertThat(cpo.call("PUT", us() + "/tariffs/IN/TST/T1", TARIFF.replace("20.00", "10.00")).statusCode()).isEqualTo(200);
        assertThat(ok(open("/api/stations/" + stationId(id, "L1"))).path("station").path("primaryTariff")
                .path("energyPriceInclVat").decimalValue()).isEqualByComparingTo("11.80");
        // Withdrawn price
        assertThat(cpo.call("DELETE", us() + "/tariffs/IN/TST/T1", null).statusCode()).isEqualTo(200);
        assertThat(ok(open("/api/stations/" + stationId(id, "L1"))).path("station").has("primaryTariff")).isFalse();

        // Connector and location patches
        assertThat(push("PATCH", "L1/E1/1", "{\"max_electric_power\":30000,\"last_updated\":\"" + at(1) + "\"}").statusCode()).isEqualTo(200);
        assertThat(push("PATCH", "L1", "{\"name\":\"Renamed\",\"last_updated\":\"" + at(1) + "\"}").statusCode()).isEqualTo(200);
        JsonNode renamed = ok(open("/api/stations/" + stationId(id, "L1"))).path("station");
        assertThat(renamed.path("name").asString()).isEqualTo("Renamed");
        assertThat(renamed.path("city").asString()).isEqualTo("Chennai");
        assertThat(renamed.path("maxPowerKw").decimalValue()).isEqualByComparingTo("30");

        // A new station by push
        assertThat(push("PUT", "L3", location("L3", "AVAILABLE", "")).statusCode()).isEqualTo(200);
        assertThat(nearby("").path("total").asInt()).isEqualTo(3);

        assertThat(push("PATCH", "L1/E1", "{\"status\":\"REMOVED\",\"last_updated\":\"" + at(2) + "\"}").statusCode()).isEqualTo(200);
        assertThat(availability(id, "L1").path("totalEvses").asInt()).isZero();

        HttpResponse<String> unknown = push("PATCH", "NOPE/E1", "{\"status\":\"AVAILABLE\"}");
        assertThat(unknown.statusCode()).isEqualTo(404);
        assertThat(json.readTree(unknown.body()).path("status_code").asInt()).isEqualTo(2003);
        assertThat(cpo.call("PATCH", us() + "/locations/IN/OTH/L1/E1", "{\"status\":\"AVAILABLE\"}").statusCode()).isEqualTo(400);
        assertThat(push("PATCH", "L1/E1", "not json").statusCode()).isEqualTo(400);
    }

    @Test
    void oneBrokenLocationDoesNotStopTheRestAndRemovedStationsDisappear() throws Exception {
        String id = goLive();
        cpo.locations = "[" + location("L1", "AVAILABLE", "\"T1\"") + ",{\"id\":\"BAD\",\"coordinates\":{\"latitude\":\"north\",\"longitude\":\"1\"}},"
                + "{\"id\":\"WORSE\",\"last_updated\":\"yesterday\"}]";
        assertThat(syncService.syncProvider(UUID.fromString(id), true)).isEqualTo(1);
        // With unreadable items in the list we cannot tell what is gone, so L2 stays
        assertThat(nearby("").path("total").asInt()).isEqualTo(2);
        assertThat(admin("GET", "/api/providers/" + id + "/sync-status", null).body()).contains("PARTIAL").contains("2 locations");

        cpo.locations = "[" + location("L1", "AVAILABLE", "\"T1\"") + "]";
        syncService.syncProvider(UUID.fromString(id), true);
        assertThat(nearby("").path("total").asInt()).isEqualTo(1);

        // An empty feed is a fault on their side, not a network that closed overnight
        cpo.locations = "[]";
        try { syncService.syncProvider(UUID.fromString(id), true); } catch (RuntimeException expected) { /* degraded */ }
        assertThat(nearby("").path("total").asInt()).isEqualTo(1);
        assertThat(providers.findById(UUID.fromString(id)).orElseThrow().getIntegrationStatus().name()).isEqualTo("DEGRADED");

        // Later polls ask only for changes, in the timestamp format OCPI allows
        cpo.locations = "[" + location("L1", "AVAILABLE", "\"T1\"") + "]";
        syncService.syncProvider(UUID.fromString(id), false);
        assertThat(cpo.locationQueries.getLast()).matches(".*date_from=\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d:\\d\\dZ");
    }

    @Test
    void availabilityIsNoLongerClaimedOnceThePartnerGoesQuiet() throws Exception {
        String id = goLive();
        Instant old = Instant.now().minus(45, ChronoUnit.MINUTES);
        jdbc.update("update charging_providers set last_sync_at=? where id=?", java.sql.Timestamp.from(old), UUID.fromString(id));
        jdbc.update("update charging_evse set synced_at=?", java.sql.Timestamp.from(old));
        JsonNode a = availability(id, "L1");
        assertThat(a.path("freshness").asString()).isEqualTo("STALE");
        assertThat(a.path("availabilityVerified").asBoolean()).isFalse();
        assertThat(nearby("?availableOnly=true").path("total").asInt()).isZero();
    }

    @Test
    void aFailedReRegistrationLeavesTheOldConnectionWorking() throws Exception {
        String id = goLive();
        assertThat(admin("POST", "/api/providers/" + id + "/credentials", "{\"tokenA\":\"nonsense\"}").statusCode()).isEqualTo(502);
        assertThat(syncService.syncProvider(UUID.fromString(id), true)).isEqualTo(2);
        assertThat(push("PATCH", "L1/E1", "{\"status\":\"CHARGING\",\"last_updated\":\"" + at(0) + "\"}").statusCode()).isEqualTo(200);
    }

    @Test
    void adminEndpointsCannotBeReachedWithoutTheKey() throws Exception {
        String body = "{\"providerName\":\"x\",\"adapterType\":\"OCPI_2_2_1\",\"countryCode\":\"IN\",\"partyId\":\"TST\"}";
        for (String path : new String[]{"/api/providers", "/api/%70roviders", "/%61pi/providers"}) {
            var response = http.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
            assertThat(response.statusCode()).as(path).isIn(400, 401, 403);
        }
        assertThat(open("/api/providers/all").statusCode()).isEqualTo(401);
        assertThat(open("/ocpi/emsp/versions").statusCode()).isEqualTo(401);
        assertThat(providers.findByCountryCodeAndPartyId("IN", "TST")).isEmpty();
    }

    // --- helpers ---

    private String goLive() throws Exception {
        String id = createProvider(cpo.base());
        ok(admin("POST", "/api/providers/" + id + "/credentials", "{\"tokenA\":\"" + StrictCpo.TOKEN_A + "\"}"));
        syncService.syncProvider(UUID.fromString(id), true);
        ok(admin("POST", "/api/providers/" + id + "/activate", null));
        return id;
    }

    private String createProvider(String baseUrl) throws Exception {
        HttpResponse<String> r = admin("POST", "/api/providers", """
                {"providerName":"Test Network","adapterType":"OCPI_2_2_1","countryCode":"IN","partyId":"TST"%s}"""
                .formatted(baseUrl == null ? "" : ",\"baseUrl\":\"" + baseUrl + "\""));
        assertThat(r.statusCode()).as(r.body()).isEqualTo(201);
        return json.readTree(r.body()).path("id").asString();
    }

    private static String location(String id, String status, String tariffIds) {
        return """
                {"country_code":"IN","party_id":"TST","id":"%s","publish":true,"name":"Test %s","address":"1 Test Road",
                 "city":"Chennai","country":"IND","coordinates":{"latitude":"13.0067","longitude":"80.2206"},
                 "time_zone":"Asia/Kolkata","opening_times":{"twentyfourseven":true},
                 "evses":[{"uid":"E1","status":"%s","physical_reference":"Bay 1","last_updated":"2026-12-01T09:00:00",
                   "connectors":[{"id":"1","standard":"IEC_62196_T2_COMBO","format":"CABLE","power_type":"DC",
                     "max_voltage":500,"max_amperage":125,"max_electric_power":60000,"tariff_ids":[%s],
                     "last_updated":"2026-12-01T09:00:00"}]}],
                 "last_updated":"2026-12-01T09:00:00"}""".formatted(id, id, status, tariffIds);
    }

    private static String at(int seconds) {
        return Instant.now().plusSeconds(seconds).truncatedTo(ChronoUnit.MILLIS).toString();
    }

    private String us() {
        return "http://localhost:" + port + "/ocpi/emsp/2.2.1";
    }

    private HttpResponse<String> push(String method, String path, String body) throws Exception {
        return cpo.call(method, us() + "/locations/IN/TST/" + path, body);
    }

    private String stationId(String providerId, String locationId) {
        return stations.findByProviderIdAndOcpiLocationId(UUID.fromString(providerId), locationId).orElseThrow().getId().toString();
    }

    private JsonNode availability(String providerId, String locationId) throws Exception {
        return ok(open("/api/stations/" + stationId(providerId, locationId) + "/availability"));
    }

    private JsonNode nearby(String query) throws Exception {
        return ok(open("/api/stations/nearby" + query));
    }

    private static JsonNode byLocation(JsonNode items, String locationId) {
        for (JsonNode item : items) if (locationId.equals(item.path("ocpiLocationId").asString())) return item;
        throw new AssertionError("No station " + locationId);
    }

    private JsonNode ok(HttpResponse<String> r) {
        assertThat(r.statusCode()).as(r.body()).isEqualTo(200);
        return json.readTree(r.body());
    }

    private HttpResponse<String> open(String path) throws Exception {
        return http.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> admin(String method, String path, String body) throws Exception {
        return http.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("X-Admin-Key", "test-admin-key").header("Content-Type", "application/json")
                .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body))
                .build(), HttpResponse.BodyHandlers.ofString());
    }
}
