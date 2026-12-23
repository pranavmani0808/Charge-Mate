package com.chargemate.ocpi.ocpi.client;

import com.chargemate.ocpi.config.OcpiProperties;
import com.chargemate.ocpi.ocpi.dto.OcpiResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JavaType;
import tools.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Resilient OCPI 2.2.1 HTTP client supporting:
 * - OCPI Base64 Token authentication header (without ever logging raw token values)
 * - Exponential backoff retries on 5xx / transient timeouts
 * - HTTP 429 Retry-After rate limit handling
 * - Standard OCPI Link / X-Total-Count paginated list retrieval
 */
@Component
public class OcpiHttpClient {

    private static final Logger log = LoggerFactory.getLogger(OcpiHttpClient.class);
    private static final Pattern NEXT_LINK_PATTERN = Pattern.compile("<([^>]+)>\\s*;\\s*rel=\"?next\"?", Pattern.CASE_INSENSITIVE);

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final OcpiProperties properties;

    public OcpiHttpClient(RestClient restClient, ObjectMapper objectMapper, OcpiProperties properties) {
        this.restClient = restClient;
        this.objectMapper = objectMapper;
        this.properties = properties;
    }

    public <T> T get(String url, String token, Class<T> dataClass) {
        ResponseEntity<String> entity = executeWithRetry(HttpMethod.GET, url, token, null);
        return parseSingle(entity.getBody(), dataClass);
    }

    public <T> List<T> getList(String url, String token, Class<T> elementClass) {
        ResponseEntity<String> entity = executeWithRetry(HttpMethod.GET, url, token, null);
        return parseList(entity.getBody(), elementClass);
    }

    public <T> List<T> getAllPaginated(String initialUrl, String token, Class<T> elementClass) {
        List<T> aggregated = new ArrayList<>();
        String nextUrl = initialUrl;
        int pageGuard = 0;

        while (nextUrl != null && !nextUrl.isBlank()) {
            if (++pageGuard > 200) {
                throw new OcpiClientException("Pagination exceeded 200 pages guard at URL: " + nextUrl, 500, 3000);
            }
            ResponseEntity<String> entity = executeWithRetry(HttpMethod.GET, nextUrl, token, null);
            List<T> pageItems = parseList(entity.getBody(), elementClass);
            aggregated.addAll(pageItems);

            nextUrl = extractNextLink(entity.getHeaders());
            if (pageItems.isEmpty()) {
                break;
            }
        }
        return aggregated;
    }

    public <B, T> T post(String url, String token, B body, Class<T> responseDataClass) {
        ResponseEntity<String> entity = executeWithRetry(HttpMethod.POST, url, token, body);
        return parseSingle(entity.getBody(), responseDataClass);
    }

    public <B, T> T put(String url, String token, B body, Class<T> responseDataClass) {
        ResponseEntity<String> entity = executeWithRetry(HttpMethod.PUT, url, token, body);
        return parseSingle(entity.getBody(), responseDataClass);
    }

    protected ResponseEntity<String> executeWithRetry(HttpMethod method, String url, String token, Object body) {
        int maxAttempts = Math.max(1, properties.maxRetries());
        long backoffMs = properties.initialBackoffMs();

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                RestClient.RequestBodySpec spec = restClient.method(method)
                        .uri(url)
                        .header(HttpHeaders.AUTHORIZATION, formatOcpiTokenHeader(token))
                        .header("X-Request-ID", UUID.randomUUID().toString())
                        .header("X-Correlation-ID", UUID.randomUUID().toString())
                        .accept(MediaType.APPLICATION_JSON);

                if (body != null) {
                    spec.contentType(MediaType.APPLICATION_JSON).body(body);
                }

                return spec.retrieve().toEntity(String.class);
            } catch (HttpClientErrorException.TooManyRequests ex) {
                long retryAfterSec = parseRetryAfterSeconds(ex.getResponseHeaders());
                if (attempt == maxAttempts) {
                    throw new OcpiRateLimitException("OCPI endpoint rate limited (429): " + url, retryAfterSec);
                }
                sleepMillis(Math.min(retryAfterSec * 1000L, 10_000L));
            } catch (HttpClientErrorException ex) {
                throw new OcpiClientException("OCPI client HTTP " + ex.getStatusCode().value() + " for " + url,
                        ex.getStatusCode().value(), 2000, ex);
            } catch (HttpServerErrorException | ResourceAccessException ex) {
                if (attempt == maxAttempts) {
                    int code = ex instanceof HttpServerErrorException s ? s.getStatusCode().value() : 503;
                    throw new OcpiClientException("OCPI upstream failed after " + attempt + " attempts: " + url,
                            code, 3000, ex);
                }
                log.warn("OCPI request failed (attempt {}/{}), backing off {} ms: {}", attempt, maxAttempts, backoffMs, url);
                sleepMillis(backoffMs);
                backoffMs *= 2;
            }
        }
        throw new OcpiClientException("OCPI request exhausted retries: " + url, 503, 3000);
    }

    public static String formatOcpiTokenHeader(String rawToken) {
        if (rawToken == null) return "";
        String encoded = Base64.getEncoder().encodeToString(rawToken.getBytes(StandardCharsets.UTF_8));
        return "Token " + encoded;
    }

    private static String extractNextLink(HttpHeaders headers) {
        if (headers == null) return null;
        List<String> linkHeaders = headers.get(HttpHeaders.LINK);
        if (linkHeaders == null) return null;
        for (String header : linkHeaders) {
            Matcher matcher = NEXT_LINK_PATTERN.matcher(header);
            if (matcher.find()) {
                return matcher.group(1);
            }
        }
        return null;
    }

    private static long parseRetryAfterSeconds(HttpHeaders headers) {
        if (headers == null) return 2;
        String value = headers.getFirst(HttpHeaders.RETRY_AFTER);
        if (value == null) return 2;
        try {
            return Math.max(1L, Long.parseLong(value.trim()));
        } catch (NumberFormatException e) {
            return 2;
        }
    }

    private <T> T parseSingle(String json, Class<T> dataClass) {
        try {
            JavaType responseType = objectMapper.getTypeFactory()
                    .constructParametricType(OcpiResponse.class, dataClass);
            OcpiResponse<T> envelope = objectMapper.readValue(json, responseType);
            if (envelope == null || !envelope.isSuccess()) {
                int code = envelope != null ? envelope.statusCode() : 3000;
                String msg = envelope != null ? envelope.statusMessage() : "Empty OCPI response";
                throw new OcpiClientException("OCPI status error " + code + ": " + msg, 502, code);
            }
            return envelope.data();
        } catch (OcpiClientException e) {
            throw e;
        } catch (Exception e) {
            throw new OcpiClientException("Failed to deserialize OCPI payload", 502, 2000, e);
        }
    }

    private <T> List<T> parseList(String json, Class<T> elementClass) {
        try {
            JavaType listType = objectMapper.getTypeFactory()
                    .constructCollectionType(List.class, elementClass);
            JavaType responseType = objectMapper.getTypeFactory()
                    .constructParametricType(OcpiResponse.class, listType);
            OcpiResponse<List<T>> envelope = objectMapper.readValue(json, responseType);
            if (envelope == null || !envelope.isSuccess()) {
                int code = envelope != null ? envelope.statusCode() : 3000;
                String msg = envelope != null ? envelope.statusMessage() : "Empty OCPI list response";
                throw new OcpiClientException("OCPI status error " + code + ": " + msg, 502, code);
            }
            return envelope.data() != null ? envelope.data() : List.of();
        } catch (OcpiClientException e) {
            throw e;
        } catch (Exception e) {
            throw new OcpiClientException("Failed to deserialize OCPI list payload", 502, 2000, e);
        }
    }

    private void sleepMillis(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
            throw new OcpiClientException("Interrupted during OCPI retry backoff", 503, 3000, ie);
        }
    }
}
