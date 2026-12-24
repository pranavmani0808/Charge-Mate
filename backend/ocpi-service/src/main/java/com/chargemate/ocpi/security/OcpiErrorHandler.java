package com.chargemate.ocpi.security;

import com.chargemate.ocpi.ocpi.client.OcpiClientException;
import com.chargemate.ocpi.ocpi.client.OcpiRateLimitException;
import com.chargemate.ocpi.ocpi.dto.OcpiResponse;
import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Turns failures into responses: the OCPI envelope for partners, plain JSON for ChargeMate's own API.
 */
@RestControllerAdvice
public class OcpiErrorHandler {

    private static final Logger log = LoggerFactory.getLogger(OcpiErrorHandler.class);

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<Object> handleNotFound(EntityNotFoundException ex, HttpServletRequest request) {
        return build(request, HttpStatus.NOT_FOUND, "NOT_FOUND", 2003, ex.getMessage());
    }

    @ExceptionHandler({IllegalArgumentException.class, ConstraintViolationException.class,
            MethodArgumentTypeMismatchException.class})
    public ResponseEntity<Object> handleBadRequest(Exception ex, HttpServletRequest request) {
        return build(request, HttpStatus.BAD_REQUEST, "BAD_REQUEST", 2001, ex.getMessage());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Object> handleUnreadable(HttpMessageNotReadableException ex, HttpServletRequest request) {
        log.warn("Unreadable request body on {}: {}", request.getServletPath(), ex.getMessage());
        return build(request, HttpStatus.BAD_REQUEST, "BAD_REQUEST", 2001, "The request body could not be read");
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Object> handleValidation(MethodArgumentNotValidException ex, HttpServletRequest request) {
        String detail = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                .findFirst()
                .orElse("Validation error");
        return build(request, HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", 2001, detail);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Object> handleConflict(DataIntegrityViolationException ex, HttpServletRequest request) {
        log.warn("Database refused a change on {}: {}", request.getServletPath(), ex.getMostSpecificCause().getMessage());
        return build(request, HttpStatus.CONFLICT, "CONFLICT", 2000, "This conflicts with a record that already exists");
    }

    @ExceptionHandler(OcpiRateLimitException.class)
    public ResponseEntity<Object> handleRateLimit(OcpiRateLimitException ex, HttpServletRequest request) {
        log.warn("OCPI upstream rate limited: retryAfterSeconds={}", ex.getRetryAfterSeconds());
        return build(request, HttpStatus.TOO_MANY_REQUESTS, "OCPI_RATE_LIMITED", 3000, ex.getMessage());
    }

    @ExceptionHandler(OcpiClientException.class)
    public ResponseEntity<Object> handleOcpiClient(OcpiClientException ex, HttpServletRequest request) {
        log.warn("OCPI protocol/client error: status={} code={}", ex.getHttpStatus(), ex.getOcpiStatusCode());
        if (isOcpi(request)) {
            // We failed while calling the partner back. OCPI reports that as 3001, or 3003 for missing endpoints,
            // and the HTTP exchange itself was fine.
            int code = ex.getOcpiStatusCode() == 3003 || ex.getOcpiStatusCode() == 3002 ? ex.getOcpiStatusCode() : 3001;
            return ResponseEntity.ok(OcpiResponse.error(code, ex.getMessage()));
        }
        return build(request, HttpStatus.BAD_GATEWAY, "OCPI_UPSTREAM_ERROR", 3000, ex.getMessage());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Object> handleUnexpected(Exception ex, HttpServletRequest request) {
        if (ex instanceof ErrorResponse known) { // unknown URL, wrong method and similar
            String message = ex instanceof ResponseStatusException rse ? rse.getReason() : known.getBody().getDetail();
            return build(request, known.getStatusCode(), "REQUEST_REJECTED", 2000, message);
        }
        log.error("Unhandled exception in OCPI service", ex);
        return build(request, HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", 3000, "An unexpected internal error occurred.");
    }

    private static boolean isOcpi(HttpServletRequest request) {
        return request.getServletPath().startsWith("/ocpi/");
    }

    private ResponseEntity<Object> build(
            HttpServletRequest request, HttpStatusCode status, String code, int ocpiCode, String message) {
        if (isOcpi(request)) {
            return ResponseEntity.status(status).body(OcpiResponse.error(ocpiCode, message));
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", code);
        body.put("message", message);
        body.put("timestamp", Instant.now().toString());
        return ResponseEntity.status(status).body(body);
    }
}
