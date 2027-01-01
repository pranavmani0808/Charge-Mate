import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { rateLimit, RATE_LIMIT_CONFIG, getClientIp } from "./lib/rate-limit";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Rate limit check
function checkRateLimit(request: Request): Response | null {
  const ip = getClientIp(request);
  const pathname = request.url.split("/").slice(3).join("/"); // Get path from URL

  // Apply different limits based on endpoint type
  let config = RATE_LIMIT_CONFIG.default;
  if (pathname.startsWith("/api/auth/")) {
    config = RATE_LIMIT_CONFIG.auth;
  } else if (request.method === "POST" || request.method === "PUT" || request.method === "DELETE") {
    config = RATE_LIMIT_CONFIG.mutation;
  } else if (pathname.includes("search") || pathname.includes("query")) {
    config = RATE_LIMIT_CONFIG.search;
  }

  if (!rateLimit(`${ip}:${pathname}`, config.maxRequests, config.windowMs)) {
    const retryAfter = Math.ceil(config.windowMs / 1000);
    return new Response(
      JSON.stringify({ error: "Too many requests", retryAfter }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": String(retryAfter),
        },
      }
    );
  }
  return null;
}

// HTTPS redirect in production
function checkHttpsRedirect(request: Request): Response | null {
  if (process.env.NODE_ENV === "production") {
    const protocol = request.headers.get("x-forwarded-proto");
    if (protocol !== "https") {
      const httpsUrl = request.url.replace(/^http:\/\//, "https://");
      return Response.redirect(httpsUrl, 301);
    }
  }
  return null;
}

// Without these the browser blocks calls to a hosted OCPI service, or to Supabase on its own domain
const originOf = (url: string | undefined) => {
  try {
    return ` ${new URL(url!).origin}`;
  } catch {
    return "";
  }
};
const API_ORIGINS =
  originOf(import.meta.env.VITE_OCPI_API_URL) + originOf(import.meta.env.VITE_SUPABASE_URL);

const BASE_CSP_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "geolocation=(self), microphone=(), camera=()",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
};

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      // Check HTTPS redirect
      const httpsRedirect = checkHttpsRedirect(request);
      if (httpsRedirect) return httpsRedirect;

      // Check rate limiting
      const rateLimitResponse = checkRateLimit(request);
      if (rateLimitResponse) return rateLimitResponse;

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const modifiedResponse = await normalizeCatastrophicSsrResponse(response);

      // Add base security headers
      for (const [key, value] of Object.entries(BASE_CSP_HEADERS)) {
        modifiedResponse.headers.set(key, value);
      }

      // Only add CSP to HTML responses
      const contentType = modifiedResponse.headers.get("content-type") ?? "";
      if (contentType.includes("text/html")) {
        const isDev = process.env.NODE_ENV !== "production";
        const scriptSrc = isDev
          ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:"
          : "script-src 'self' 'unsafe-inline'";
        const styleSrc = isDev
          ? "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com"
          : "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com";

        modifiedResponse.headers.set(
          "Content-Security-Policy",
          [
            "default-src 'self'",
            scriptSrc,
            styleSrc,
            "img-src 'self' data: https: https://unpkg.com",
            "font-src 'self' data: https://fonts.gstatic.com https://fonts.googleapis.com",
            // wss: Safari throws, and the whole page fails, if live updates are not allowed here
            "connect-src 'self' https://*.supabase.co wss://*.supabase.co" +
              (isDev ? " ws: wss: http://localhost:8090 http://127.0.0.1:8090" : "") +
              API_ORIGINS,
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
          ].join("; ")
        );
      }

      return modifiedResponse;
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: {
          "content-type": "text/html; charset=utf-8",
          ...BASE_CSP_HEADERS,
        },
      });
    }
  },
};
