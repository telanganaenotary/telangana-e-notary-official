import { SERVICE_KEYS } from "@/lib/domain/services/keys";
import type { CatalogueKind } from "@/data/catalogue/types";
import type { MeeSevaDepartmentId } from "@/data/meeseva/departments";

// GA4 event catalogue (docs/04 A10.2). Every parameter is an enum or a number: free text cannot be
// expressed, so a name, phone, email, reference, search term or form value can never be sent.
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

/** A param is either one of a fixed list of strings, or a finite number. */
type ParamSpec = readonly string[] | "number";

export const EVENT_SPECS = {
  enquiry_started: { service: SERVICE_KEYS },
  enquiry_submitted: { service: SERVICE_KEYS },
  enquiry_failed: { service: SERVICE_KEYS, state: ENQUIRY_FAILED_STATES },
  bci_acknowledged: { service: SERVICE_KEYS },
  meeseva_checklist_completed: { department: DEPARTMENTS },
  // Never the search term (docs/04 A10.2).
  catalogue_search: { kind: CATALOGUE_KINDS },
  web_vitals: { metric: WEB_VITAL_METRICS, value: "number", rating: WEB_VITAL_RATINGS },
} as const satisfies Record<string, Record<string, ParamSpec>>;

type Specs = typeof EVENT_SPECS;
export type AnalyticsEventName = keyof Specs;

export type AnalyticsEventParams<E extends AnalyticsEventName> = {
  [P in keyof Specs[E]]: Specs[E][P] extends readonly (infer V)[] ? V : number;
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
