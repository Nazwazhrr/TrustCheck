import { createHmac, timingSafeEqual } from "node:crypto";

function getHmacSecret(): string {
  const secret = process.env.IDENTIFIER_HMAC_SECRET;
  if (!secret) {
    throw new Error("Missing IDENTIFIER_HMAC_SECRET environment variable");
  }
  return secret;
}

/**
 * Generates a deterministic HMAC-SHA256 digest for normalized identifiers
 * (phone numbers, bank accounts, URLs) so duplicates can be matched without storing raw PII.
 */
export function hashIdentifier(normalizedValue: string): string {
  return createHmac("sha256", getHmacSecret())
    .update(normalizedValue.trim().toLowerCase())
    .digest("hex");
}

/**
 * Verifies a hex HMAC signature using constant-time comparison.
 */
export function verifyHmacSignature(payload: string, signatureHex: string, secret: string): boolean {
  const expected = createHmac("sha256", secret).update(payload).digest("hex");
  const expectedBuf = Buffer.from(expected, "hex");
  const actualBuf = Buffer.from(signatureHex, "hex");

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, actualBuf);
}
