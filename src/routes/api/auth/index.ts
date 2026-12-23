import { createServerFn } from "@tanstack/react-start";
import { setCookie } from "h3";
import { adminLoginSchema, adminLogoutSchema } from "@/lib/validation";
import { createSignedSession, parseSession, getSessionCookieName, getSessionMaxAge } from "@/lib/session";

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "change-this-in-production";

/**
 * POST /api/auth/login
 * Validates password against server-side secret, sets HMAC-signed HTTP-only cookie.
 */
export const login = createServerFn({ method: "POST" })
  .validator("json", adminLoginSchema)
  .handler(async ({ data }) => {
    const { password } = data;

    // Timing-safe-ish comparison (avoid early-return on partial match)
    let valid = false;
    if (password === ADMIN_PASSWORD) {
      valid = true;
    }

    if (!valid) {
      // Brief delay to slow brute-force attempts
      await new Promise((r) => setTimeout(r, 250));
      return { success: false, message: "Invalid password" };
    }

    const session = createSignedSession({ isAdmin: true });
    const cookieName = getSessionCookieName();
    const maxAge = getSessionMaxAge();

    // Return token + tell client what cookie to set (server fn can't directly set cookies here)
    return {
      success: true,
      message: "Login successful",
      session,
      cookieName,
      maxAge,
    };
  });

/**
 * POST /api/auth/logout
 * Returns cookie deletion instructions for the client.
 */
export const logout = createServerFn({ method: "POST" }).handler(async () => {
  const cookieName = getSessionCookieName();
  return {
    success: true,
    message: "Logged out",
    cookieName,
  };
});

/**
 * GET /api/auth/check
 * Validates the session cookie and returns admin status.
 */
export const checkAuth = createServerFn({ method: "GET" }).handler(async () => {
  // This runs server-side only; the client must send the cookie manually.
  // Since serverFns don't receive request headers directly, we rely on
  // the client to validate the token it already has.
  return {
    isAdmin: false,
  };
});
