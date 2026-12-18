import { sendGAEvent } from "@next/third-parties/google";
import { gaMeasurementId } from "@/lib/env/public";
import { isAnalyticsEventName, sanitizeEventParams, type AnalyticsEventName, type AnalyticsEventParams } from "./events";

// The only caller of sendGAEvent (tech.md A6, docs/04 A10.2). Client-safe. Drops every parameter
// that is not on the event's allowlist, and does nothing when GA4 is not configured (Preview, dev).

export function track<E extends AnalyticsEventName>(name: E, params: AnalyticsEventParams<E>): void {
  if (!gaMeasurementId) return;
  if (!isAnalyticsEventName(name)) return;
  sendGAEvent("event", name, sanitizeEventParams(name, params));
}
