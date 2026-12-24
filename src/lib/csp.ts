/**
 * Content Security Policy utilities.
 */

/**
 * Generate a random nonce for CSP.
 */
export function createNonce(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return btoa(String.fromCharCode(...array)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

/**
 * Get a nonce from the request context.
 * This should be set by the server and passed through to the client.
 */
export function getNonceFromContext(context: Record<string, unknown>): string | null {
  return (context.nonce as string) ?? null;
}
