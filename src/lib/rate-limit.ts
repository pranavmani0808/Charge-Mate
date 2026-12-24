interface RateLimitEntry {
  count: number;
  resetTime: number;
}

// In-memory rate limit store
const limits = new Map<string, RateLimitEntry>();

/**
 * Rate limiter using sliding window algorithm.
 * @param key - Unique identifier (e.g., IP address)
 * @param maxRequests - Maximum requests allowed in the window
 * @param windowMs - Window size in milliseconds
 * @returns Whether the request is allowed
 */
export function rateLimit(key: string, maxRequests: number = 100, windowMs: number = 60_000): boolean {
  const now = Date.now();
  const entry = limits.get(key);

  if (!entry || now > entry.resetTime) {
    // New window
    limits.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (entry.count >= maxRequests) {
    return false;
  }

  entry.count++;
  return true;
}

/**
 * Get remaining requests for a key.
 */
export function getRateLimitRemaining(key: string): number {
  const entry = limits.get(key);
  if (!entry) return 0;
  return Math.max(0, 100 - entry.count);
}

/**
 * Get retry-after delay in seconds.
 */
export function getRateLimitRetryAfter(key: string): number {
  const entry = limits.get(key);
  if (!entry) return 0;
  return Math.max(0, Math.ceil((entry.resetTime - Date.now()) / 1000));
}

/**
 * Clean up expired entries periodically.
 */
export function cleanupRateLimits(): void {
  const now = Date.now();
  for (const [key, entry] of limits.entries()) {
    if (now > entry.resetTime) {
      limits.delete(key);
    }
  }
}

// Cleanup every 5 minutes
setInterval(cleanupRateLimits, 5 * 60 * 1000);

/**
 * Extract client IP from Request headers.
 */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "127.0.0.1";
}

/**
 * Default rate limit config for different endpoint types.
 */
export const RATE_LIMIT_CONFIG = {
  default: { maxRequests: 100, windowMs: 60_000 },
  auth: { maxRequests: 5, windowMs: 60_000 },
  mutation: { maxRequests: 10, windowMs: 60_000 },
  search: { maxRequests: 30, windowMs: 60_000 },
} as const;
