package com.chargemate.ocpi.security;

import com.chargemate.ocpi.config.OcpiProperties;
import org.springframework.stereotype.Service;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * Server-side AES-256-GCM encryption for OCPI credentials at rest.
 * Tokens are never logged or returned in plaintext after encryption.
 */
@Service
public class CredentialCryptoService {

    private static final String TRANSFORMATION = "AES/GCM/NoPadding";
    private static final int GCM_IV_LENGTH = 12;
    private static final int GCM_TAG_BITS = 128;

    private final SecretKey secretKey;
    private final SecureRandom secureRandom = new SecureRandom();

    public CredentialCryptoService(OcpiProperties properties) {
        this.secretKey = deriveKey(properties.credentialEncryptionKey());
    }

    private SecretKey deriveKey(String configuredKey) {
        try {
            if (configuredKey != null && !configuredKey.isBlank()) {
                byte[] decoded = Base64.getDecoder().decode(configuredKey.trim());
                if (decoded.length == 32) {
                    return new SecretKeySpec(decoded, "AES");
                }
                MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
                return new SecretKeySpec(sha256.digest(configuredKey.getBytes(StandardCharsets.UTF_8)), "AES");
            }
            // Ephemeral in-memory fallback when no key env var is supplied (safe for tests/local ephemeral start)
            byte[] randomBytes = new byte[32];
            secureRandom.nextBytes(randomBytes);
            return new SecretKeySpec(randomBytes, "AES");
        } catch (IllegalArgumentException e) {
            try {
                MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
                return new SecretKeySpec(sha256.digest(configuredKey.getBytes(StandardCharsets.UTF_8)), "AES");
            } catch (Exception ex) {
                throw new IllegalStateException("Failed to initialize credential encryption key", ex);
            }
        } catch (Exception e) {
            throw new IllegalStateException("Failed to initialize credential encryption key", e);
        }
    }

    public String encrypt(String plaintext) {
        if (plaintext == null || plaintext.isBlank()) {
            return null;
        }
        try {
            byte[] iv = new byte[GCM_IV_LENGTH];
            secureRandom.nextBytes(iv);

            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.ENCRYPT_MODE, secretKey, new GCMParameterSpec(GCM_TAG_BITS, iv));
            byte[] ciphertext = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));

            byte[] combined = new byte[iv.length + ciphertext.length];
            System.arraycopy(iv, 0, combined, 0, iv.length);
            System.arraycopy(ciphertext, 0, combined, iv.length, ciphertext.length);
            return Base64.getEncoder().encodeToString(combined);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to encrypt OCPI credential", e);
        }
    }

    public String decrypt(String encryptedBase64) {
        if (encryptedBase64 == null || encryptedBase64.isBlank()) {
            return null;
        }
        try {
            byte[] combined = Base64.getDecoder().decode(encryptedBase64);
            if (combined.length <= GCM_IV_LENGTH) {
                throw new IllegalArgumentException("Corrupted encrypted payload");
            }
            byte[] iv = new byte[GCM_IV_LENGTH];
            byte[] ciphertext = new byte[combined.length - GCM_IV_LENGTH];
            System.arraycopy(combined, 0, iv, 0, GCM_IV_LENGTH);
            System.arraycopy(combined, GCM_IV_LENGTH, ciphertext, 0, ciphertext.length);

            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.DECRYPT_MODE, secretKey, new GCMParameterSpec(GCM_TAG_BITS, iv));
            byte[] plaintext = cipher.doFinal(ciphertext);
            return new String(plaintext, StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to decrypt OCPI credential", e);
        }
    }

    public String sha256Hex(String token) {
        if (token == null) return null;
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(token.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    public String generateSecureToken() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public static String maskToken(String token) {
        if (token == null || token.length() <= 6) {
            return "******";
        }
        return token.substring(0, 3) + "****" + token.substring(token.length() - 3);
    }
}
