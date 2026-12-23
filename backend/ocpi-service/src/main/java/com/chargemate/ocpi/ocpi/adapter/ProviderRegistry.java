package com.chargemate.ocpi.ocpi.adapter;

import com.chargemate.ocpi.domain.enums.ProviderAdapterType;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Registry resolving the concrete ProviderAdapter implementation for a configured operator.
 */
@Component
public class ProviderRegistry {

    private final List<ProviderAdapter> adapters;

    public ProviderRegistry(List<ProviderAdapter> adapters) {
        this.adapters = adapters;
    }

    public ProviderAdapter resolve(ProviderAdapterType type) {
        return adapters.stream()
                .filter(adapter -> adapter.supports(type))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("No ProviderAdapter registered for type: " + type));
    }
}
