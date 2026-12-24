package com.chargemate.ocpi;

import com.chargemate.ocpi.config.OcpiProperties;
import com.chargemate.ocpi.security.CredentialCryptoService;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class CredentialCryptoServiceTest {

    @Test
    void encryptsAndDecryptsTokensWithoutExposingPlaintext() {
        OcpiProperties props = new OcpiProperties(
                "IN", "CHM", "http://localhost:8090", "ChargeMate", "https://chargemate.local",
                5000, 10000, 3, 100, false, 60000,
                "Y2hhcmdlbWF0ZS10ZXN0LTMyLWJ5dGUta2V5LTEyMzQ=",
                "test-admin-key", List.of("http://localhost:8080"), false, 0);
        CredentialCryptoService crypto = new CredentialCryptoService(props);

        String secretToken = "cpo-live-secret-token-xyz-987654";
        String encrypted = crypto.encrypt(secretToken);

        assertThat(encrypted).isNotBlank().doesNotContain(secretToken);
        assertThat(crypto.decrypt(encrypted)).isEqualTo(secretToken);
        assertThat(crypto.sha256Hex(secretToken)).hasSize(64);
        assertThat(CredentialCryptoService.maskToken(secretToken)).isEqualTo("cpo****654");
    }
}
