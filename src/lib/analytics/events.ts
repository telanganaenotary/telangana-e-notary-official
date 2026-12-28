import { SERVICE_KEYS } from "@/lib/domain/services/keys";
import type { CatalogueKind } from "@/data/catalogue/types";
import type { MeeSevaDepartmentId } from "@/data/meeseva/departments";
import type { SocialNetwork } from "@/data/site";

// GA4 event catalogue (docs/04 A10.2). Every parameter is an enum, a number, or a short value checked
// against a strict pattern (an internal route path, a letters-only button label slug): free text
// cannot be expressed, so a name, phone, email, reference, search term or form value can never be sent.
// Client-safe and import-light: `departments.ts` is imported as a type only (its data stays out of
// the main bundle), and tests/unit/analytics.test.ts checks the literal list against it.

const DEPARTMENTS = [
  "revenue",
  "civil-supplies",
  "municipal-administration",
  "registration-stamps",
  "election",
  "education-employment",
  "utilities",
  "police",
  "labour-industries-other",
] as const satisfies readonly MeeSevaDepartmentId[];

const CATALOGUE_KINDS = ["affidavit", "deed", "agreement", "nri"] as const satisfies readonly CatalogueKind[];

export const ENQUIRY_FAILED_STATES = ["not_delivered", "throttled", "forbidden", "invalid", "network"] as const;
export const WEB_VITAL_METRICS = ["CLS", "FCP", "INP", "LCP", "TTFB"] as const;
export const WEB_VITAL_RATINGS = ["good", "needs-improvement", "poor"] as const;
/** Page region a click came from (the nearest landmark of the clicked element). */
export const CLICK_AREAS = ["header", "footer", "main", "form", "dialog"] as const;
export const SOCIAL_NETWORKS = ["facebook", "instagram"] as const satisfies readonly SocialNetwork[];

/** Internal route path only: lowercase slug segments, no query, hash, digits-only runs or free text. */
const PATH_PATTERN = /^\/(?:[a-z][a-z0-9-]*(?:\/[a-z][a-z0-9-]*)*)?$/;
/** A button label reduced to a slug of letters and hyphens (no digits, so no phone numbers or refs). */
const SLUG_PATTERN = /^[a-z]+(?:-[a-z]+)*$/;

/**
 * A param is one of a fixed list of strings, a finite number, or a short value that must match a
 * strict pattern ("path": an internal route; "slug": a button label slug). Free text cannot pass.
 */
type ParamSpec = readonly string[] | "number" | "path" | "slug";

const PATTERN_MAX = { path: 120, slug: 40 } as const;
const PATTERNS = { path: PATH_PATTERN, slug: SLUG_PATTERN } as const;

export const EVENT_SPECS = {
  enquiry_started: { service: SERVICE_KEYS },
  enquiry_submit_attempted: { service: SERVICE_KEYS },
  enquiry_submitted: { service: SERVICE_KEYS },
  enquiry_failed: { service: SERVICE_KEYS, state: ENQUIRY_FAILED_STATES },
  bci_acknowledged: { service: SERVICE_KEYS },
  meeseva_checklist_completed: { department: DEPARTMENTS },
  // Never the search term (docs/04 A10.2).
  catalogue_search: { kind: CATALOGUE_KINDS },
  web_vitals: { metric: WEB_VITAL_METRICS, value: "number", rating: WEB_VITAL_RATINGS },
  // Click events from the delegated listener (src/components/analytics/click-tracker.tsx).
  // Never the phone number, email address or link query string.
  phone_click: { area: CLICK_AREAS },
  email_click: { area: CLICK_AREAS },
  social_click: { network: SOCIAL_NETWORKS, area: CLICK_AREAS },
  link_click: { area: CLICK_AREAS, link_path: "path" },
  button_click: { area: CLICK_AREAS, button_label: "slug" },
} as const satisfies Record<string, Record<string, ParamSpec>>;

type Specs = typeof EVENT_SPECS;
export type AnalyticsEventName = keyof Specs;

export type AnalyticsEventParams<E extends AnalyticsEventName> = {
  [P in keyof Specs[E]]: Specs[E][P] extends readonly (infer V)[] ? V : Specs[E][P] extends "number" ? number : string;
};

export type SanitizedParams = Record<string, string | number>;

/**
 * Keeps only allowlisted parameters whose value is valid for the event: a listed enum member, or a
 * finite number (rounded to 3 decimals). Everything else is dropped. Takes `unknown` input so the
 * guarantee holds even when a caller bypasses the types.
 */
export function sanitizeEventParams(name: AnalyticsEventName, params: unknown): SanitizedParams {
  const out: SanitizedParams = {};
  if (typeof params !== "object" || params === null) return out;
  const spec: Record<string, ParamSpec> = EVENT_SPECS[name];
  const input = params as Record<string, unknown>;
  for (const key of Object.keys(spec)) {
    const rule = spec[key];
    if (!Object.hasOwn(input, key) || rule === undefined) continue;
    const value = input[key];
    if (rule === "number") {
      if (typeof value === "number" && Number.isFinite(value)) out[key] = Math.round(value * 1000) / 1000;
    } else if (rule === "path" || rule === "slug") {
      if (typeof value === "string" && value.length <= PATTERN_MAX[rule] && PATTERNS[rule].test(value)) out[key] = value;
    } else if (typeof value === "string" && rule.includes(value)) {
      out[key] = value;
    }
  }
  return out;
}

/** True for an event name on the catalogue (guards `track` against a bypassed type). */
export function isAnalyticsEventName(name: unknown): name is AnalyticsEventName {
  return typeof name === "string" && Object.hasOwn(EVENT_SPECS, name);
}
