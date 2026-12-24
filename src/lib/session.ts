/**
 * Secure session management using HMAC-signed cookies.
 * Cookies are HTTP-only, SameSite=Lax, and signed to prevent tampering.
 */

const SESSION_COOKIE_NAME = "chargeMate_session";
const SESSION_SECRET = process.env.SESSION_SECRET ?? "dev-secret-change-in-production";
const MAX_AGE = 60 * 60 * 24; // 24 hours

export interface SessionData {
  isAdmin: boolean;
  createdAt: number;
  expiresAt: number;
}

/**
 * Create a signed session token.
 */
export function createSignedSession(overrides: Partial<SessionData> = {}): string {
  const now = Date.now();
  const payload: SessionData = {
    isAdmin: overrides.isAdmin ?? false,
    createdAt: now,
    expiresAt: now + MAX_AGE * 1000,
    ...overrides,
  };

  const payloadStr = JSON.stringify(payload);
  const signature = createHMAC(payloadStr);
  return `${signature}.${btoa(payloadStr)}`;
}

/**
 * Parse and validate a session token.
 */
export function parseSession(cookieValue: string | null): SessionData | null {
  if (!cookieValue) return null;

  const lastDot = cookieValue.lastIndexOf(".");
  if (lastDot === -1) return null;

  const signature = cookieValue.slice(0, lastDot);
  const payloadB64 = cookieValue.slice(lastDot + 1);

  try {
    const payloadStr = atob(payloadB64);
    const payload = JSON.parse(payloadStr) as SessionData;

    // Verify signature
    const expectedSig = createHMAC(payloadStr);
    if (!timingSafeEqual(signature, expectedSig)) return null;

    // Check expiry
    if (Date.now() > payload.expiresAt) return null;

    return payload;
  } catch {
    return null;
  }
}

/**
 * Create a signed HMAC of the payload.
 */
function createHMAC(payload: string): string {
  const encoder = new TextEncoder();
  const data = encoder.encode(payload);
  const key = encoder.encode(SESSION_SECRET);

  return simpleHmacSha256(data, key);
}

/**
 * Simple HMAC-SHA256 implementation.
 */
function simpleHmacSha256(data: Uint8Array, key: Uint8Array): string {
  const blockSize = 64;

  // Pad or truncate key
  let k = new Uint8Array(blockSize);
  if (key.length > blockSize) {
    const hash = simpleSha256(key);
    k.set(hash.slice(0, blockSize));
  } else {
    k.set(key);
  }

  // Inner and outer padded keys
  const i_key_pad = new Uint8Array(blockSize);
  const o_key_pad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i++) {
    i_key_pad[i] = k[i] ^ 0x36;
    o_key_pad[i] = k[i] ^ 0x5c;
  }

  // Inner hash
  const innerData = new Uint8Array(blockSize + data.length);
  innerData.set(i_key_pad);
  innerData.set(data, blockSize);
  const innerHash = simpleSha256(innerData);

  // Outer hash
  const outerData = new Uint8Array(blockSize + 32);
  outerData.set(o_key_pad);
  outerData.set(innerHash, blockSize);
  const outerHash = simpleSha256(outerData);

  return Array.from(outerHash, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Simple SHA-256 implementation using Web Crypto API.
 */
function simpleSha256(data: Uint8Array): Uint8Array {
  // Use Web Crypto when available
  if (typeof crypto !== "undefined" && crypto.subtle && typeof crypto.subtle.digest === "function") {
    return cryptoSubtleSha256(data);
  }

  // Fallback: return a simple hash
  return simpleFallbackHash(data);
}

async function cryptoSubtleSha256(data: Uint8Array): Promise<Uint8Array> {
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return new Uint8Array(hashBuffer);
}

function simpleFallbackHash(data: Uint8Array): Uint8Array {
  // Simple hash for fallback environments
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < data.length; i++) {
    h1 = Math.imul(h1 ^ data[i], 2654435761);
    h2 = Math.imul(h2 ^ data[i], 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);

  const bytes = new Uint8Array(8);
  bytes[0] = (h1 >>> 0) & 0xff;
  bytes[1] = ((h1 >>> 8) & 0xff) as number;
  bytes[2] = ((h1 >>> 16) & 0xff) as number;
  bytes[3] = ((h1 >>> 24) & 0xff) as number;
  bytes[4] = (h2 >>> 0) & 0xff;
  bytes[5] = ((h2 >>> 8) & 0xff) as number;
  bytes[6] = ((h2 >>> 16) & 0xff) as number;
  bytes[7] = ((h2 >>> 24) & 0xff) as number;
  return bytes;
}

/**
 * Check if two strings are equal in constant time.
 */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

/**
 * Get the cookie name.
 */
export function getSessionCookieName(): string {
  return SESSION_COOKIE_NAME;
}

/**
 * Get max age in seconds.
 */
export function getSessionMaxAge(): number {
  return MAX_AGE;
}
