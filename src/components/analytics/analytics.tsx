import { GoogleAnalytics, GoogleTagManager } from "@next/third-parties/google";
import { gaMeasurementId, gtmId } from "@/lib/env/public";
import { ClickTracker } from "./click-tracker";

// Analytics loader (docs/04 A10.2). Rendered only by the (site) root layout, never by (studio) or
// global-not-found. Google Tag Manager wins when NEXT_PUBLIC_GTM_ID is set (GA4 is then configured
// inside the container), so the two loaders never both count a page view. The click tracker ships
// in this same deferred chunk. Renders nothing unless one of the two IDs is set.

export function Analytics() {
  if (!gtmId && !gaMeasurementId) return null;
  return (
    <>
      {gtmId ? <GoogleTagManager gtmId={gtmId} /> : gaMeasurementId ? <GoogleAnalytics gaId={gaMeasurementId} /> : null}
      <ClickTracker />
    </>
  );
}
