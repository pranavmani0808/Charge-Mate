package com.chargemate.ocpi.security;

import com.chargemate.ocpi.config.OcpiProperties;
import org.springframework.stereotype.Component;

import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.util.Optional;

/**
 * Partners tell us which URLs to call, so each one must be HTTPS and must not point into our own network.
 */
@Component
public class PartnerUrlPolicy {

    private final boolean allowInsecure;

    public PartnerUrlPolicy(OcpiProperties properties) {
        this.allowInsecure = properties.allowInsecurePartnerUrls();
    }

    /** Returns the reason a URL is refused, or empty when it may be called. */
    public Optional<String> problemWith(String url) {
        URI uri;
        try {
            uri = URI.create(url.trim());
        } catch (RuntimeException ex) {
            return Optional.of("not a valid URL");
        }
        String scheme = uri.getScheme();
        if (uri.getHost() == null || scheme == null) {
            return Optional.of("must be an absolute URL");
        }
        if (allowInsecure && (scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))) {
            return Optional.empty();
        }
        if (!scheme.equalsIgnoreCase("https")) {
            return Optional.of("must use https");
        }
        try {
            for (InetAddress address : InetAddress.getAllByName(uri.getHost())) {
                if (isInternal(address)) {
                    return Optional.of("points to a private network address");
                }
            }
        } catch (UnknownHostException ex) {
            return Optional.of("host name does not resolve");
        }
        return Optional.empty();
    }

    static boolean isInternal(InetAddress address) {
        byte[] b = address.getAddress();
        boolean uniqueLocalV6 = b.length == 16 && (b[0] & 0xfe) == 0xfc;
        boolean carrierNat = b.length == 4 && (b[0] & 0xff) == 100 && (b[1] & 0xc0) == 64;
        return address.isLoopbackAddress() || address.isAnyLocalAddress() || address.isLinkLocalAddress()
                || address.isSiteLocalAddress() || address.isMulticastAddress() || uniqueLocalV6 || carrierNat;
    }
}
