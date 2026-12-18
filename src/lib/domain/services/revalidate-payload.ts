import { z } from "zod";
import { SERVICE_KEYS, type ServiceKey } from "./keys";

// Webhook contract for POST /api/revalidate (docs/04 A3). Lives in lib/ because route handlers may
// import only next/*, server-only, next-sanity/webhook and src/lib/** (tech.md A8), so Zod stays here.

/** Cache tag shared by every route that shows service content. */
export const CORE_SERVICES_TAG = "core-services";
/** Per-service tag. */
export const coreServiceTag = (key: ServiceKey) => `core-service:${key}` as const;

/** Webhook projection: `{ _id, _type, "key": serviceKey }`. Anything else is a 400. */
export const RevalidatePayload = z.object({
  _id: z.string().min(1).max(128),
  _type: z.literal("coreService"),
  key: z.enum(SERVICE_KEYS),
});
export type RevalidatePayload = z.infer<typeof RevalidatePayload>;

/** Largest accepted webhook body, in bytes. */
export const MAX_WEBHOOK_BODY_BYTES = 16 * 1024;
/** Signatures older (or further in the future) than this are rejected as replays. */
export const MAX_SIGNATURE_AGE_SECONDS = 300;

/**
 * Reads `t=` from the `sanity-webhook-signature` header (`t=<timestamp>,v1=<signature>`).
 * Sanity sends milliseconds; a seconds value is also accepted. Null when absent or malformed.
 */
export function signatureTimestampMs(header: string | null): number | null {
  if (!header) return null;
  const match = /(?:^|,)\s*t=(\d{1,16})(?:,|$)/.exec(header);
  if (!match?.[1]) return null;
  const value = Number(match[1]);
  return value < 1e11 ? value * 1000 : value;
}

/** True when the header has no usable timestamp or it is more than 300 s from `nowMs`. */
export function isStaleSignature(header: string | null, nowMs: number): boolean {
  const t = signatureTimestampMs(header);
  return t === null || Math.abs(nowMs - t) > MAX_SIGNATURE_AGE_SECONDS * 1000;
}
