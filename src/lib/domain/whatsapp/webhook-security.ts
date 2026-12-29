import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// Meta webhook authentication (docs/04 A8.5). Pure Node crypto, no env reads and no logging.
// Server-only by use: nothing in the browser bundle imports this module.

const SIGNATURE = /^sha256=([0-9a-f]{64})$/i;

/**
 * True when `signatureHeader` is `sha256=<hex>` and the hex is the HMAC-SHA256 of the exact raw body,
 * keyed with the Meta App Secret. Compared in constant time after a length check. Pass the raw bytes
 * when you have them: a string is hashed as UTF-8, which equals the bytes only for valid UTF-8.
 */
export function verifyMetaSignature(rawBody: string | Uint8Array, signatureHeader: string | null, appSecret: string): boolean {
  if (!appSecret || !signatureHeader) return false;
  const hex = SIGNATURE.exec(signatureHeader.trim())?.[1];
  if (!hex) return false;

  const expected = createHmac("sha256", appSecret).update(rawBody).digest();
  const given = Buffer.from(hex, "hex");
  if (given.length !== expected.length) return false;
  return timingSafeEqual(given, expected);
}

/**
 * Constant-time equality of two secrets of any length (the Meta `hub.verify_token`). Both sides are
 * digested first, so the comparison time never depends on the expected value's length.
 */
export function secretsEqual(given: string, expected: string): boolean {
  if (!expected) return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}
