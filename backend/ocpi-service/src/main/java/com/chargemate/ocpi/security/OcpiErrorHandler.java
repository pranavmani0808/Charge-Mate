package com.chargemate.ocpi.security;

import com.chargemate.ocpi.ocpi.client.OcpiClientException;
import com.chargemate.ocpi.ocpi.client.OcpiRateLimitException;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class OcpiErrorHandler {

    private static final Logger log = LoggerFactory.getLogger(OcpiErrorHandler.class);

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<Map<String, Object>> handleNotFound(EntityNotFoundException ex) {
        return build(HttpStatus.NOT_FOUND, "NOT_FOUND", ex.getMessage());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleBadRequest(IllegalArgumentException ex) {
        return build(HttpStatus.BAD_REQUEST, "BAD_REQUEST", ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {
        String detail = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                .findFirst()
                .orElse("Validation error");
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", detail);
    }

    @ExceptionHandler(OcpiRateLimitException.class)
    public ResponseEntity<Map<String, Object>> handleRateLimit(OcpiRateLimitException ex) {
        log.warn("OCPI upstream rate limited: retryAfterSeconds={}", ex.getRetryAfterSeconds());
        return build(HttpStatus.TOO_MANY_REQUESTS, "OCPI_RATE_LIMITED", ex.getMessage());
    }

    @ExceptionHandler(OcpiClientException.class)
    public ResponseEntity<Map<String, Object>> handleOcpiClient(OcpiClientException ex) {
        log.warn("OCPI protocol/client error: status={} code={}", ex.getHttpStatus(), ex.getOcpiStatusCode());
        return build(HttpStatus.BAD_GATEWAY, "OCPI_UPSTREAM_ERROR", ex.getMessage());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleUnexpected(Exception ex) {
        log.error("Unhandled exception in OCPI service", ex);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "An unexpected internal error occurred.");
    }

    private ResponseEntity<Map<String, Object>> build(HttpStatus status, String code, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", code);
        body.put("message", message);
        body.put("timestamp", Instant.now().toString());
        return ResponseEntity.status(status).body(body);
    }
}
