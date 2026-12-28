import { gaMeasurementId, gtmId } from "@/lib/env/public";
import type { AnalyticsEventName, AnalyticsEventParams } from "./events";

// The only caller of sendGAEvent / sendGTMEvent (tech.md A6, docs/04 A10.2). Client-safe. Drops every
// parameter that is not on the event's allowlist, and does nothing when analytics is not configured
// (Preview, dev). With GTM configured, the event is pushed to the dataLayer as
// `{ event: name, ...params }`, which a GTM "Custom Event" trigger picks up; otherwise it goes
// straight to gtag.js.

export function track<E extends AnalyticsEventName>(name: E, params: AnalyticsEventParams<E>): void {
  if (!gtmId && !gaMeasurementId) return;
  // The catalogue and @next/third-parties load on first use, so pages that only call track() on an
  // interaction (catalogue search, forms) do not carry them in their initial JavaScript
  // (docs/06 A6 route budget).
  Promise.all([import("./events"), import("@next/third-parties/google")])
    .then(([events, google]) => {
      if (!events.isAnalyticsEventName(name)) return;
      const safe = events.sanitizeEventParams(name, params);
      if (gtmId) google.sendGTMEvent({ event: name, ...safe });
      else google.sendGAEvent("event", name, safe);
    })
    .catch(() => undefined); // analytics must never break the page
}
