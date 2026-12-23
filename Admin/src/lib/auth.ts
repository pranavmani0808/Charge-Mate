/**
 * Admin authentication helper.
 * Handles login/logout with the main app's auth API.
 */

const API_BASE = "http://localhost:3000";
const SESSION_STORAGE_KEY = "chargeMate_admin_session";

export interface SessionData {
  isAdmin: boolean;
  createdAt: number;
  expiresAt: number;
}

export interface LoginResult {
  success: boolean;
  message: string;
  session?: string;
  cookieName?: string;
  maxAge?: number;
}

export interface LogoutResult {
  success: boolean;
  message: string;
  cookieName?: string;
}

/**
 * Login to admin panel via server API.
 * The server validates the password and returns a signed session token.
 * Client stores the token in sessionStorage.
 */
export async function adminLogin(password: string): Promise<LoginResult> {
  try {
    const response = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password }),
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data: LoginResult = await response.json();

    if (data.success && data.session) {
      // Store session token for subsequent requests
      sessionStorage.setItem(SESSION_STORAGE_KEY, data.session);
      // Also set the cookie on the client side if provided
      if (data.cookieName && data.maxAge) {
        document.cookie = `${data.cookieName}=${data.session}; max-age=${data.maxAge}; path=/; SameSite=Lax`;
      }
    }

    return data;
  } catch (error) {
    console.error("Login failed:", error);
    return {
      success: false,
      message: "Network error. Please try again.",
    };
  }
}

/**
 * Logout from admin panel.
 * Clears the stored session and calls the server logout endpoint.
 */
export async function adminLogout(): Promise<LogoutResult> {
  try {
    const response = await fetch(`${API_BASE}/api/auth/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data: LogoutResult = await response.json();

    // Clear stored session
    sessionStorage.removeItem(SESSION_STORAGE_KEY);

    // Clear the cookie
    if (data.cookieName) {
      document.cookie = `${data.cookieName}=; max-age=0; path=/`;
    }

    return data;
  } catch (error) {
    console.error("Logout failed:", error);
    // Still clear local state even if server call fails
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    return {
      success: true,
      message: "Logged out (local only)",
    };
  }
}

/**
 * Check if the user is currently authenticated.
 * Validates the stored session token.
 */
export function checkAuth(): boolean {
  const session = sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (!session) return false;

  try {
    // Parse the session token (format: signature.payload_base64)
    const lastDot = session.lastIndexOf(".");
    if (lastDot === -1) return false;

    const payloadB64 = session.slice(lastDot + 1);
    const payloadStr = atob(payloadB64);
    const payload: SessionData = JSON.parse(payloadStr);

    // Check if admin and not expired
    return payload.isAdmin && Date.now() < payload.expiresAt;
  } catch {
    return false;
  }
}

/**
 * Get the current session data.
 */
export function getSession(): SessionData | null {
  const session = sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (!session) return null;

  try {
    const lastDot = session.lastIndexOf(".");
    if (lastDot === -1) return null;

    const payloadB64 = session.slice(lastDot + 1);
    const payloadStr = atob(payloadB64);
    return JSON.parse(payloadStr) as SessionData;
  } catch {
    return null;
  }
}
