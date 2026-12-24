package com.chargemate.ocpi.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

import java.util.ArrayList;
import java.util.List;

/**
 * Refuses to start in production with settings that would lose partner tokens or expose the admin API.
 */
@Configuration
@Profile("prod")
public class ProductionConfigGuard {

    public ProductionConfigGuard(OcpiProperties properties, @Value("${spring.datasource.url}") String datasourceUrl) {
        List<String> problems = problems(properties, datasourceUrl);
        if (!problems.isEmpty()) {
            throw new IllegalStateException("Unsafe production configuration: " + String.join("; ", problems));
        }
    }

    static List<String> problems(OcpiProperties p, String datasourceUrl) {
        List<String> problems = new ArrayList<>();
        if (isBlank(p.credentialEncryptionKey())) {
            problems.add("OCPI_CREDENTIAL_ENCRYPTION_KEY is not set, so partner tokens would be unreadable after a restart");
        }
        if (isBlank(p.adminApiKey()) || p.adminApiKey().length() < 24) {
            problems.add("CHARGEMATE_ADMIN_API_KEY must be at least 24 characters");
        }
        if (!p.publicBaseUrl().startsWith("https://")) {
            problems.add("OCPI_EMSP_PUBLIC_BASE_URL must be the public https address partners will call");
        }
        if (p.allowInsecurePartnerUrls()) {
            problems.add("allow-insecure-partner-urls must be off");
        }
        if (datasourceUrl == null || !datasourceUrl.startsWith("jdbc:postgresql:")) {
            problems.add("SUPABASE_DB_URL must point to PostgreSQL");
        }
        return problems;
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
