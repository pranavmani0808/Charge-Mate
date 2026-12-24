package com.chargemate.ocpi.security;

import com.chargemate.ocpi.config.OcpiProperties;
import com.chargemate.ocpi.domain.entity.ProviderCredentialEntity;
import com.chargemate.ocpi.ocpi.dto.OcpiResponse;
import com.chargemate.ocpi.repository.ProviderCredentialRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Authenticates:
 * 1. Inbound OCPI 2.2.1 CPO push/callback requests on /ocpi/emsp/** via Authorization: Token <token>
 * 2. Provider administration (everything under /api/providers except the public list) via X-Admin-Key
 */
@Component
public class OcpiAuthenticationFilter extends OncePerRequestFilter {

    public static final String ATTR_PROVIDER_ID = "chargemate.ocpi.providerId";

    /** All a partner may reach before registration is complete. */
    private static final Set<String> HANDSHAKE_PATHS =
            Set.of("/ocpi/emsp/versions", "/ocpi/emsp/2.2.1", "/ocpi/emsp/2.2.1/credentials");

    private final ProviderCredentialRepository credentialRepository;
    private final CredentialCryptoService cryptoService;
    private final OcpiProperties properties;
    private final ObjectMapper objectMapper;

    public OcpiAuthenticationFilter(
            ProviderCredentialRepository credentialRepository,
            CredentialCryptoService cryptoService,
            OcpiProperties properties,
            ObjectMapper objectMapper
    ) {
        this.credentialRepository = credentialRepository;
        this.cryptoService = cryptoService;
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        // The decoded path, so an encoded letter cannot slip past these checks
        String path = request.getServletPath();
        String method = request.getMethod();

        if (path.startsWith("/ocpi/emsp/")) {
            UUID providerId = authenticateOcpiInbound(request, path);
            if (providerId == null) {
                writeOcpiUnauthorized(response, "Missing or invalid OCPI Authorization Token");
                return;
            }
            request.setAttribute(ATTR_PROVIDER_ID, providerId);
            UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                    "ocpi-cpo:" + providerId, null, List.of(new SimpleGrantedAuthority("ROLE_OCPI_CPO")));
            SecurityContextHolder.getContext().setAuthentication(auth);
        } else if (path.startsWith("/api/providers") && !"OPTIONS".equalsIgnoreCase(method)
                && !("GET".equalsIgnoreCase(method) && path.equals("/api/providers"))) {
            if (!authenticateAdmin(request)) {
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.getWriter().write("{\"error\":\"UNAUTHORIZED\",\"message\":\"Valid X-Admin-Key required for provider administration\"}");
                return;
            }
            UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                    "chargemate-admin", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
            SecurityContextHolder.getContext().setAuthentication(auth);
        }

        filterChain.doFilter(request, response);
    }

    private UUID authenticateOcpiInbound(HttpServletRequest request, String path) {
        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.regionMatches(true, 0, "Token ", 0, 6)) {
            return null;
        }
        String rawCredential = authHeader.substring(6).trim();
        if (rawCredential.isEmpty()) {
            return null;
        }

        // OCPI 2.2.1 specifies Base64-encoded token; accept decoded or raw for interoperability
        String decodedCandidate = tryDecodeBase64(rawCredential);

        List<ProviderCredentialEntity> credentials = credentialRepository.findAll();
        for (ProviderCredentialEntity cred : credentials) {
            if (cred.getEncryptedTokenB() == null) continue;
            boolean registered = "ACTIVE".equals(cred.getCredentialStatus());
            boolean registering = "HANDSHAKE_PENDING".equals(cred.getCredentialStatus()) && HANDSHAKE_PATHS.contains(path);
            if (!registered && !registering) continue;
            String expectedTokenB;
            try {
                expectedTokenB = cryptoService.decrypt(cred.getEncryptedTokenB());
            } catch (IllegalStateException ex) {
                logger.warn("Stored token for credential " + cred.getId() + " cannot be decrypted. Was the encryption key changed?");
                continue;
            }

            if (constantTimeEquals(expectedTokenB, rawCredential)
                    || (decodedCandidate != null && constantTimeEquals(expectedTokenB, decodedCandidate))) {
                return cred.getProvider().getId();
            }
        }
        return null;
    }

    private boolean authenticateAdmin(HttpServletRequest request) {
        String configuredKey = properties.adminApiKey();
        if (configuredKey == null || configuredKey.isBlank()) {
            return false;
        }
        String suppliedKey = request.getHeader("X-Admin-Key");
        if (suppliedKey == null) {
            String bearer = request.getHeader(HttpHeaders.AUTHORIZATION);
            if (bearer != null && bearer.startsWith("Bearer ")) {
                suppliedKey = bearer.substring(7).trim();
            }
        }
        return suppliedKey != null && constantTimeEquals(configuredKey, suppliedKey);
    }

    private String tryDecodeBase64(String value) {
        try {
            byte[] bytes = Base64.getDecoder().decode(value);
            String decoded = new String(bytes, StandardCharsets.UTF_8);
            return decoded.isBlank() ? null : decoded;
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    private boolean constantTimeEquals(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }

    private void writeOcpiUnauthorized(HttpServletResponse response, String message) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        OcpiResponse<Void> body = OcpiResponse.error(2001, message);
        response.getWriter().write(objectMapper.writeValueAsString(body));
    }
}
