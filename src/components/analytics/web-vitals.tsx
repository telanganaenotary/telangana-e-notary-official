"use client";

import { useReportWebVitals } from "next/web-vitals";
import { track } from "@/lib/analytics/track";
import { WEB_VITAL_METRICS, WEB_VITAL_RATINGS } from "@/lib/analytics/events";

// Field Core Web Vitals to GA4 (docs/04 A10.2). The callback is module-level so its reference never
// changes (Next would otherwise report duplicates). CLS is unitless; the others are milliseconds.

type Metric = Parameters<Parameters<typeof useReportWebVitals>[0]>[0];

function isMetricName(v: string): v is (typeof WEB_VITAL_METRICS)[number] {
  return (WEB_VITAL_METRICS as readonly string[]).includes(v);
}
function isRating(v: unknown): v is (typeof WEB_VITAL_RATINGS)[number] {
  return typeof v === "string" && (WEB_VITAL_RATINGS as readonly string[]).includes(v);
}

export function reportWebVital(metric: Metric): void {
  if (!isMetricName(metric.name) || !isRating(metric.rating)) return; // e.g. Next.js-specific custom metrics
  track("web_vitals", { metric: metric.name, value: metric.value, rating: metric.rating });
}

export function WebVitals() {
  useReportWebVitals(reportWebVital);
  return null;
}
