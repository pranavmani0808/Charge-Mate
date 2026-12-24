package com.chargemate.ocpi;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.concurrent.Executors;

/**
 * A made-up charging network for tests that follows the OCPI 2.2.1 text closely, unlike the friendlier
 * MockCpoController: SENDER roles, Base64 tokens only, timestamps without a zone, and a call back to our
 * versions endpoint while it is still answering our registration.
 */
class StrictCpo implements AutoCloseable {

    static final String TOKEN_A = "strict-token-a";
    final HttpServer server;
    final HttpClient http = HttpClient.newHttpClient();
    final JsonMapper json = JsonMapper.builder().build();
    final List<String> locationQueries = new ArrayList<>();
    String acceptedToken = TOKEN_A;
    String tokenForChargeMate = "strict-token-c";
    String chargeMateToken;
    String chargeMateVersions;
    String partyId = "TST";
    String locations = "[]";
    String tariffs = "[]";
    boolean down;

    StrictCpo() throws IOException {
        server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        server.setExecutor(Executors.newCachedThreadPool());
        server.createContext("/", this::handle);
        server.start();
    }

    String base() {
        return "http://localhost:" + server.getAddress().getPort();
    }

    private void handle(HttpExchange ex) throws IOException {
        try {
            String path = ex.getRequestURI().getPath();
            if (down) {
                send(ex, 503, "{}");
            } else if (!("Token " + b64(acceptedToken)).equals(ex.getRequestHeaders().getFirst("Authorization"))) {
                send(ex, 401, envelope("null", 2001));
            } else if (path.equals("/versions")) {
                send(ex, 200, envelope("[{\"version\":\"2.2.1\",\"url\":\"" + base() + "/2.2.1\"}]", 1000));
            } else if (path.equals("/2.2.1")) {
                send(ex, 200, envelope("""
                        {"version":"2.2.1","endpoints":[
                          {"identifier":"credentials","role":"RECEIVER","url":"%1$s/2.2.1/credentials"},
                          {"identifier":"locations","role":"SENDER","url":"%1$s/2.2.1/locations"},
                          {"identifier":"tariffs","role":"SENDER","url":"%1$s/2.2.1/tariffs"},
                          {"identifier":"tokens","role":"RECEIVER","url":"%1$s/2.2.1/tokens"}]}
                        """.formatted(base()), 1000));
            } else if (path.equals("/2.2.1/credentials") && ex.getRequestMethod().equals("POST")) {
                JsonNode theirs = json.readTree(ex.getRequestBody().readAllBytes());
                chargeMateToken = theirs.path("token").asString();
                chargeMateVersions = theirs.path("url").asString();
                // "The Receiver fetches the client's endpoints" before it answers
                if (call("GET", chargeMateVersions, null).statusCode() != 200) {
                    send(ex, 200, envelope("null", 3001));
                    return;
                }
                acceptedToken = tokenForChargeMate;
                send(ex, 200, envelope(credentials(tokenForChargeMate), 1000));
            } else if (path.equals("/2.2.1/locations")) {
                locationQueries.add(String.valueOf(ex.getRequestURI().getQuery()));
                send(ex, 200, envelope(locations, 1000));
            } else if (path.equals("/2.2.1/tariffs")) {
                send(ex, 200, envelope(tariffs, 1000));
            } else {
                send(ex, 404, envelope("null", 2000));
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    String credentials(String token) {
        return """
                {"token":"%s","url":"%s/versions","roles":[{"role":"CPO","party_id":"%s","country_code":"IN",
                 "business_details":{"name":"Test Network"}}]}""".formatted(token, base(), partyId);
    }

    /** Calls ChargeMate the way the partner's platform would. */
    HttpResponse<String> call(String method, String url, String body) throws IOException, InterruptedException {
        return http.send(HttpRequest.newBuilder(URI.create(url))
                .header("Authorization", "Token " + b64(chargeMateToken))
                .header("Content-Type", "application/json")
                .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body))
                .build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String envelope(String data, int code) {
        return "{\"data\":" + data + ",\"status_code\":" + code + ",\"timestamp\":\"2026-12-01T09:00:00\"}";
    }

    private static String b64(String token) {
        return Base64.getEncoder().encodeToString(String.valueOf(token).getBytes(StandardCharsets.UTF_8));
    }

    private static void send(HttpExchange ex, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().add("Content-Type", "application/json");
        ex.sendResponseHeaders(status, bytes.length);
        ex.getResponseBody().write(bytes);
        ex.close();
    }

    @Override
    public void close() {
        server.stop(0);
    }
}
