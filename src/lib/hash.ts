import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { getServerEnv } from "@/lib/env/server";

// Hashing helpers (docs/04 A8, A10). Server only: uses node:crypto and the LOG_HASH_SECRET key.
// Phone numbers, IPs and emails are never stored or logged in clear. They appear in Redis keys and
// logs only as an HMAC, so a leaked key space reveals nothing without the secret.

/** SHA-256 as lowercase hex. Used for the consent notice hash and other unkeyed digests. */
export function sha256Hex(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

/** HMAC-SHA-256 as lowercase hex, keyed with LOG_HASH_SECRET. For rate-limit and dedup keys, logs. */
export function hmacHex(value: string): string {
  return createHmac("sha256", getServerEnv().LOG_HASH_SECRET).update(value).digest("hex");
}

/**
 * HMAC-SHA-256 as lowercase hex with a caller-supplied key and a byte payload. For verifying a vendor's
 * signature over a raw request body (Meta `X-Hub-Signature-256`), where the key is the vendor's secret
 * and not LOG_HASH_SECRET.
 */
export function hmacSha256Hex(key: string, payload: Uint8Array): string {
  return createHmac("sha256", key).update(payload).digest("hex");
}
/**
 * Deterministic JSON: object keys sorted, `undefined` properties omitted, arrays in order, so the
 * same data always hashes the same. Throws on values JSON cannot represent (NaN, Infinity, bigint,
 * function, symbol) and on cycles, because a silent difference would break a hash comparison.
 */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalise(value, new Set()));
}

function canonicalise(value: unknown, seen: Set<object>): unknown {
  if (value === null) return null;
  switch (typeof value) {
    case "string":
    case "boolean":
      return value;
    case "number":
      if (!Number.isFinite(value)) throw new TypeError("canonicalJson: non-finite number");
      return value;
    case "object":
      break;
    default:
      throw new TypeError(`canonicalJson: unsupported ${typeof value}`);
  }

  if (seen.has(value)) throw new TypeError("canonicalJson: circular reference");
  seen.add(value);
  try {
    if (Array.isArray(value)) return value.map((item) => canonicalise(item === undefined ? null : item, seen));
    // Date and other objects with toJSON serialise through it, as JSON.stringify would.
    const toJson = (value as { toJSON?: unknown }).toJSON;
    if (typeof toJson === "function") return canonicalise((toJson as () => unknown).call(value), seen);

    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      const child = (value as Record<string, unknown>)[key];
      if (child !== undefined) out[key] = canonicalise(child, seen);
    }
    return out;
  } finally {
    seen.delete(value);
  }
}

const HEX = /^(?:[0-9a-f]{2})*$/i;

/** Constant-time comparison of two hex strings. False for unequal lengths or non-hex input. */
export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length || !HEX.test(a) || !HEX.test(b)) return false;
  return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}
