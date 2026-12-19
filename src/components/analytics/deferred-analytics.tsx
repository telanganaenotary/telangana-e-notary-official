"use client";

import dynamic from "next/dynamic";
import { gaMeasurementId } from "@/lib/env/public";

// Mounts <Analytics /> and <WebVitals /> after hydration (docs/04 A10.2, docs/06 A6). Both pull in
// @next/third-parties, next/script and next/web-vitals, about 7 KB gzip. GA4 loads afterInteractive
// anyway, so deferring the two islands changes no behaviour but keeps that code out of every
// page's initial route JS (budget: +15 KB, tech.md A8). The consent default stays a
// beforeInteractive script (GaConsentDefault), so consent is denied before gtag.js can run.
// When NEXT_PUBLIC_GA_MEASUREMENT_ID is unset the build inlines `undefined` and neither chunk loads.

const Analytics = dynamic(() => import("./analytics").then((m) => m.Analytics), { ssr: false });
const WebVitals = dynamic(() => import("./web-vitals").then((m) => m.WebVitals), { ssr: false });

export function DeferredAnalytics() {
  if (!gaMeasurementId) return null;
  return (
    <>
      <Analytics />
      <WebVitals />
    </>
  );
}
