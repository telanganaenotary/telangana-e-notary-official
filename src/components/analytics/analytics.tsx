import { GoogleAnalytics } from "@next/third-parties/google";
import { gaMeasurementId } from "@/lib/env/public";

// GA4 loader (docs/04 A10.2). Rendered only by the (site) root layout, never by (studio) or
// global-not-found. Renders nothing unless NEXT_PUBLIC_GA_MEASUREMENT_ID is set.

export function Analytics() {
  if (!gaMeasurementId) return null;
  return <GoogleAnalytics gaId={gaMeasurementId} />;
}
