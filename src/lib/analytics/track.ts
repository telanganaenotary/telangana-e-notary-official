import { gaMeasurementId } from "@/lib/env/public";
import { isAnalyticsEventName, sanitizeEventParams, type AnalyticsEventName, type AnalyticsEventParams } from "./events";

// The only caller of sendGAEvent (tech.md A6, docs/04 A10.2). Client-safe. Drops every parameter
// that is not on the event's allowlist, and does nothing when GA4 is not configured (Preview, dev).

export function track<E extends AnalyticsEventName>(name: E, params: AnalyticsEventParams<E>): void {
  if (!gaMeasurementId) return;
  if (!isAnalyticsEventName(name)) return;
  const safe = sanitizeEventParams(name, params);
  // Loaded on first use, so pages that only call track() on an interaction (catalogue search, forms)
  // do not carry @next/third-parties in their initial JavaScript (docs/06 A6 route budget).
  import("@next/third-parties/google")
    .then((google) => google.sendGAEvent("event", name, safe))
    .catch(() => undefined); // analytics must never break the page
}
