"use client";

import dynamic from "next/dynamic";
import { analyticsEnabled } from "@/lib/env/public";

// Mounts <Analytics /> (loader + click tracker) and <WebVitals /> after hydration (docs/04 A10.2, docs/06 A6).
// They pull in @next/third-parties, next/script and next/web-vitals, about 7 KB gzip. GTM and GA4 load
// afterInteractive anyway, so deferring the islands changes no behaviour but keeps that code out of
// every page's initial route JS (budget: +15 KB, tech.md A8). The consent default stays a
// beforeInteractive script (GaConsentDefault), so the consent state is set before gtm.js / gtag.js can run.
// When neither NEXT_PUBLIC_GTM_ID nor NEXT_PUBLIC_GA_MEASUREMENT_ID is set, no chunk loads.

const Analytics = dynamic(() => import("./analytics").then((m) => m.Analytics), { ssr: false });
const WebVitals = dynamic(() => import("./web-vitals").then((m) => m.WebVitals), { ssr: false });

export function DeferredAnalytics() {
  if (!analyticsEnabled) return null;
  return (
    <>
      <Analytics />
      <WebVitals />
    </>
  );
}
