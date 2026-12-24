package com.chargemate.ocpi.mockcpo;

import com.chargemate.ocpi.ocpi.dto.OcpiCdrDto;
import com.chargemate.ocpi.ocpi.dto.OcpiCredentialsDto.*;
import com.chargemate.ocpi.ocpi.dto.OcpiLocationDtos.*;
import com.chargemate.ocpi.ocpi.dto.OcpiResponse;
import com.chargemate.ocpi.ocpi.dto.OcpiSessionDto;
import com.chargemate.ocpi.ocpi.dto.OcpiTariffDto.*;
import com.chargemate.ocpi.ocpi.dto.OcpiVersionDtos.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Local Mock OCPI 2.2.1 CPO Server for development & automated integration tests.
 * SIMULATED ONLY — never enabled in production profiles.
 * Exercises Version Discovery, Credentials exchange (TOKEN_A -> TOKEN_C),
 * paginated Locations + EVSE + Connectors, incremental date_from sync,
 * Tariffs, Sessions, CDRs, and transient 429/503 resilience tests.
 */
@RestController
@RequestMapping("/mock-cpo/ocpi")
@Profile({"dev", "test", "mock-cpo"})
public class MockCpoController {

    public static final String SIMULATED_TOKEN_A = "mock-cpo-token-a-dev";
    public static final String SIMULATED_TOKEN_C = "mock-cpo-token-c-active";

    private final AtomicInteger transientFailureCountdown = new AtomicInteger(0);
    private final AtomicInteger rateLimitCountdown = new AtomicInteger(0);

    public void injectTransientFailures(int count) {
        transientFailureCountdown.set(count);
    }

    public void injectRateLimitResponses(int count) {
        rateLimitCountdown.set(count);
    }

    @GetMapping("/versions")
    public ResponseEntity<OcpiResponse<List<VersionEntry>>> versions(HttpServletRequest request) {
        if (!isAuthorized(request)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(OcpiResponse.error(2001, "Invalid mock CPO token"));
        }
        String base = resolveBase(request);
        return ResponseEntity.ok(OcpiResponse.ok(List.of(
                new VersionEntry("2.1.1", base + "/mock-cpo/ocpi/2.1.1"),
                new VersionEntry("2.2.1", base + "/mock-cpo/ocpi/2.2.1")
        )));
    }

    @GetMapping("/2.2.1")
    public ResponseEntity<OcpiResponse<VersionDetails>> versionDetails(HttpServletRequest request) {
        if (!isAuthorized(request)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(OcpiResponse.error(2001, "Invalid mock CPO token"));
        }
        String base = resolveBase(request);
        return ResponseEntity.ok(OcpiResponse.ok(new VersionDetails("2.2.1", List.of(
                new EndpointInfo("credentials", "SENDER", base + "/mock-cpo/ocpi/2.2.1/credentials"),
                new EndpointInfo("locations", "SENDER", base + "/mock-cpo/ocpi/2.2.1/locations"),
                new EndpointInfo("tariffs", "SENDER", base + "/mock-cpo/ocpi/2.2.1/tariffs"),
                new EndpointInfo("sessions", "SENDER", base + "/mock-cpo/ocpi/2.2.1/sessions"),
                new EndpointInfo("cdrs", "SENDER", base + "/mock-cpo/ocpi/2.2.1/cdrs")
        ))));
    }

    @PostMapping("/2.2.1/credentials")
    public ResponseEntity<OcpiResponse<Credentials>> exchangeCredentials(
            HttpServletRequest request,
            @RequestBody Credentials emspCredentials
    ) {
        if (!isAuthorized(request)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(OcpiResponse.error(2001, "Invalid TOKEN_A"));
        }
        String base = resolveBase(request);
        Credentials cpoCreds = new Credentials(
                SIMULATED_TOKEN_C,
                base + "/mock-cpo/ocpi/versions",
                List.of(new CredentialsRole(
                        "CPO",
                        new BusinessDetails("Simulated TN CPO Sandbox", "https://simulated-cpo.local", null),
                        "SIM",
                        "IN"
                ))
        );
        return ResponseEntity.ok(OcpiResponse.ok(cpoCreds));
    }

    @GetMapping("/2.2.1/locations")
    public ResponseEntity<OcpiResponse<List<Location>>> getLocations(
            HttpServletRequest request,
            @RequestParam(defaultValue = "0") int offset,
            @RequestParam(defaultValue = "50") int limit,
            @RequestParam(name = "date_from", required = false) String dateFrom
    ) {
        if (!isAuthorized(request)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(OcpiResponse.error(2001, "Unauthorized"));
        }
        if (rateLimitCountdown.getAndUpdate(v -> Math.max(0, v - 1)) > 0) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header(HttpHeaders.RETRY_AFTER, "1")
                    .body(OcpiResponse.error(3001, "SIMULATED rate limit"));
        }
        if (transientFailureCountdown.getAndUpdate(v -> Math.max(0, v - 1)) > 0) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(OcpiResponse.error(3000, "SIMULATED transient error"));
        }

        List<Location> all = buildSimulatedLocations();
        if (dateFrom != null && !dateFrom.isBlank()) {
            Instant since = Instant.parse(dateFrom);
            all = all.stream().filter(l -> l.lastUpdated() != null && l.lastUpdated().isAfter(since)).toList();
        }

        int safeLimit = Math.max(1, limit);
        int fromIdx = Math.min(Math.max(0, offset), all.size());
        int toIdx = Math.min(fromIdx + safeLimit, all.size());
        List<Location> slice = all.subList(fromIdx, toIdx);

        ResponseEntity.BodyBuilder builder = ResponseEntity.ok()
                .header("X-Total-Count", String.valueOf(all.size()))
                .header("X-Limit", String.valueOf(safeLimit));

        if (toIdx < all.size()) {
            String base = resolveBase(request);
            String nextUrl = base + "/mock-cpo/ocpi/2.2.1/locations?offset=" + toIdx + "&limit=" + safeLimit;
            if (dateFrom != null && !dateFrom.isBlank()) {
                nextUrl += "&date_from=" + dateFrom;
            }
            builder.header(HttpHeaders.LINK, "<" + nextUrl + ">; rel=\"next\"");
        }
        return builder.body(OcpiResponse.ok(slice));
    }

    @GetMapping("/2.2.1/tariffs")
    public ResponseEntity<OcpiResponse<List<Tariff>>> getTariffs(HttpServletRequest request) {
        if (!isAuthorized(request)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(OcpiResponse.error(2001, "Unauthorized"));
        }
        Tariff dcTariff = new Tariff(
                "IN", "SIM", "SIM-TARIFF-DC-60", "INR", "REGULAR",
                List.of(new TariffElement(
                        List.of(
                                new PriceComponent("ENERGY", new BigDecimal("21.50"), new BigDecimal("18.0"), 1),
                                new PriceComponent("FLAT", new BigDecimal("10.00"), new BigDecimal("18.0"), 1)
                        ),
                        new TariffRestrictions("06:00", "23:00", null, null, List.of("MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"), null, null, null, null, null, null, null, null, null)
                )),
                null, null,
                Instant.now().minus(2, ChronoUnit.MINUTES)
        );
        return ResponseEntity.ok(OcpiResponse.ok(List.of(dcTariff)));
    }

    @GetMapping("/2.2.1/sessions")
    public ResponseEntity<OcpiResponse<List<OcpiSessionDto>>> getSessions(HttpServletRequest request) {
        if (!isAuthorized(request)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(OcpiResponse.error(2001, "Unauthorized"));
        }
        Instant now = Instant.now();
        OcpiSessionDto sample = new OcpiSessionDto(
                "IN", "SIM", "SIM-SESS-1001",
                now.minus(45, ChronoUnit.MINUTES),
                now.minus(10, ChronoUnit.MINUTES),
                new BigDecimal("24.60"),
                "SIM-LOC-CHN-01", "SIM-EVSE-CHN-1", "1",
                "INR",
                new OcpiSessionDto.Price(new BigDecimal("528.90"), new BigDecimal("624.10")),
                "COMPLETED",
                now.minus(10, ChronoUnit.MINUTES)
        );
        return ResponseEntity.ok(OcpiResponse.ok(List.of(sample)));
    }

    @GetMapping("/2.2.1/cdrs")
    public ResponseEntity<OcpiResponse<List<OcpiCdrDto>>> getCdrs(HttpServletRequest request) {
        if (!isAuthorized(request)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(OcpiResponse.error(2001, "Unauthorized"));
        }
        Instant now = Instant.now();
        OcpiCdrDto cdr = new OcpiCdrDto(
                "IN", "SIM", "SIM-CDR-9001",
                now.minus(45, ChronoUnit.MINUTES),
                now.minus(10, ChronoUnit.MINUTES),
                "SIM-SESS-1001",
                new OcpiCdrDto.CdrLocation("SIM-LOC-CHN-01", "SIM-EVSE-CHN-1", "1"),
                "INR",
                new OcpiSessionDto.Price(new BigDecimal("528.90"), new BigDecimal("624.10")),
                new BigDecimal("24.60"),
                new BigDecimal("0.58"),
                new BigDecimal("0.00"),
                now.minus(9, ChronoUnit.MINUTES)
        );
        return ResponseEntity.ok(OcpiResponse.ok(List.of(cdr)));
    }

    private List<Location> buildSimulatedLocations() {
        Instant now = Instant.now();
        return List.of(
                new Location(
                        "IN", "SIM", "SIM-LOC-CHN-01", true,
                        "[SIMULATED] Guindy Fast Hub (Sandbox)",
                        "GST Road, Guindy Industrial Estate", "Chennai", "600032", "Tamil Nadu", "IND",
                        new GeoLocation("13.0067", "80.2206"),
                        List.of(
                                new Evse("SIM-EVSE-CHN-1", "IN*SIM*E1", "AVAILABLE",
                                        List.of("CHARGING_PROFILE_CAPABLE"),
                                        List.of(
                                                new Connector("1", "IEC_62196_T2_COMBO", "CABLE", "DC", 500, 125, 60000,
                                                        List.of("SIM-TARIFF-DC-60"), null, now.minus(1, ChronoUnit.MINUTES)),
                                                new Connector("2", "IEC_62196_T2", "SOCKET", "AC_3_PHASE", 400, 32, 22000,
                                                        List.of("SIM-TARIFF-DC-60"), null, now.minus(1, ChronoUnit.MINUTES))
                                        ),
                                        "0", "BAY-A1", now.minus(1, ChronoUnit.MINUTES)),
                                new Evse("SIM-EVSE-CHN-2", "IN*SIM*E2", "CHARGING",
                                        List.of(),
                                        List.of(new Connector("1", "IEC_62196_T2_COMBO", "CABLE", "DC", 500, 125, 60000,
                                                List.of("SIM-TARIFF-DC-60"), null, now.minus(2, ChronoUnit.MINUTES))),
                                        "0", "BAY-A2", now.minus(2, ChronoUnit.MINUTES)),
                                new Evse("SIM-EVSE-CHN-3", "IN*SIM*E3", "RESERVED",
                                        List.of(),
                                        List.of(new Connector("1", "IEC_62196_T2_COMBO", "CABLE", "DC", 500, 125, 60000,
                                                List.of("SIM-TARIFF-DC-60"), null, now.minus(2, ChronoUnit.MINUTES))),
                                        "0", "BAY-A3", now.minus(2, ChronoUnit.MINUTES))
                        ),
                        new OperatorBusinessDetails("Simulated TN CPO Sandbox", null),
                        "Asia/Kolkata",
                        new Hours(true, List.of()),
                        now.minus(1, ChronoUnit.MINUTES)
                ),
                new Location(
                        "IN", "SIM", "SIM-LOC-VPM-02", true,
                        "[SIMULATED] Villupuram NH32 Plaza (Sandbox)",
                        "Chennai-Trichy Highway, Vikravandi", "Villupuram", "605652", "Tamil Nadu", "IND",
                        new GeoLocation("11.9881", "79.5284"),
                        List.of(
                                new Evse("SIM-EVSE-VPM-1", "IN*SIM*E4", "OUTOFORDER",
                                        List.of(),
                                        List.of(new Connector("1", "IEC_62196_T2_COMBO", "CABLE", "DC", 800, 150, 120000,
                                                List.of("SIM-TARIFF-DC-60"), null, now.minus(45, ChronoUnit.MINUTES))),
                                        "0", "BAY-B1", now.minus(45, ChronoUnit.MINUTES)),
                                new Evse("SIM-EVSE-VPM-2", "IN*SIM*E5", "UNKNOWN",
                                        List.of(),
                                        List.of(new Connector("1", "IEC_62196_T2_COMBO", "CABLE", "DC", 800, 150, 120000,
                                                List.of("SIM-TARIFF-DC-60"), null, now.minus(45, ChronoUnit.MINUTES))),
                                        "0", "BAY-B2", now.minus(45, ChronoUnit.MINUTES))
                        ),
                        new OperatorBusinessDetails("Simulated TN CPO Sandbox", null),
                        "Asia/Kolkata",
                        new Hours(true, List.of()),
                        now.minus(45, ChronoUnit.MINUTES)
                ),
                new Location(
                        "IN", "SIM", "SIM-LOC-CBE-03", true,
                        "[SIMULATED] Avinashi Highway Hub (Sandbox)",
                        "NH-544 Neelambur Bypass", "Coimbatore", "641062", "Tamil Nadu", "IND",
                        new GeoLocation("11.0695", "77.0929"),
                        List.of(
                                new Evse("SIM-EVSE-CBE-1", "IN*SIM*E6", "AVAILABLE",
                                        List.of(),
                                        List.of(new Connector("1", "IEC_62196_T2_COMBO", "CABLE", "DC", 800, 225, 180000,
                                                List.of("SIM-TARIFF-DC-60"), null, now.minus(12, ChronoUnit.MINUTES))),
                                        "0", "BAY-C1", now.minus(12, ChronoUnit.MINUTES))
                        ),
                        new OperatorBusinessDetails("Simulated TN CPO Sandbox", null),
                        "Asia/Kolkata",
                        new Hours(true, List.of()),
                        now.minus(12, ChronoUnit.MINUTES)
                )
        );
    }

    private boolean isAuthorized(HttpServletRequest request) {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header == null || !header.startsWith("Token ")) return false;
        String raw = header.substring(6).trim();
        String decoded = raw;
        try {
            decoded = new String(Base64.getDecoder().decode(raw), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ignored) {}
        return SIMULATED_TOKEN_A.equals(raw) || SIMULATED_TOKEN_A.equals(decoded)
                || SIMULATED_TOKEN_C.equals(raw) || SIMULATED_TOKEN_C.equals(decoded);
    }

    private String resolveBase(HttpServletRequest request) {
        String scheme = request.getScheme();
        String host = request.getServerName();
        int port = request.getServerPort();
        return scheme + "://" + host + ((port == 80 || port == 443) ? "" : ":" + port);
    }
}
