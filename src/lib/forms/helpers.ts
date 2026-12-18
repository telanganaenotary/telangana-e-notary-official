import type { ErrorsDictionary } from "@/lib/i18n/types";
import { isErrorKey } from "@/lib/domain/enquiry/error-keys";
import { toMailtoBody } from "@/lib/domain/enquiry/summary";

// Small pure helpers shared by the enquiry form components (T8.31 to T8.39) and the Batch 3 field
// groups. Client-safe: no DOM access, no server modules.

/**
 * The form values react-hook-form holds. `details` is whatever the service's field group registers
 * under `details.*`; the Zod schema for the service is the authority on its shape.
 */
export interface EnquiryFormValues {
  service: string;
  contact: Record<string, unknown>;
  consent: Record<string, unknown>;
  details: Record<string, unknown>;
  meta?: Record<string, unknown>;
}

/**
 * The DOM id of the control for a field path. Every field uses this, so the error summary can link
 * to it: `contact.phone.national` is `contact-phone-national`.
 */
export function fieldId(path: string): string {
  return path.replaceAll(".", "-");
}

/** `{name}` placeholders replaced from `values`. An unknown placeholder is left as it is. */
export function fillTemplate(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => (Object.hasOwn(values, key) ? String(values[key]) : whole));
}

/** The text for an error key from the dictionary. Anything that is not a known key reads as invalid. */
export function errorText(errors: ErrorsDictionary, key: unknown): string {
  return isErrorKey(key) ? errors[key] : errors["errors.field.invalid"];
}

/**
 * Removes values that mean "not answered": empty strings, null, undefined and NaN, at any depth. A
 * required field then reads as `errors.field.required` instead of a length error, and an optional
 * field left blank (email, notes) is simply absent. `false` and `0` are answers and stay.
 */
export function dropEmpty<T>(value: T): T | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "string") return (value.trim() === "" ? undefined : value) as T | undefined;
  if (typeof value === "number") return Number.isNaN(value) ? undefined : value;
  if (Array.isArray(value)) {
    return value.map((entry: unknown) => dropEmpty(entry)).filter((entry) => entry !== undefined) as T;
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      const cleaned = dropEmpty(entry);
      if (cleaned !== undefined) out[key] = cleaned;
    }
    return out as T;
  }
  return value;
}

const UTM_LIMITS = { utm_source: 40, utm_medium: 40, utm_campaign: 60 } as const;

/**
 * `utm` for the submission meta (docs/03 A5.1). Values are cut to the schema limit and reduced to
 * letters, digits and `_ . -`, so a stray query string can never make a valid form fail. Returns
 * `undefined` when there is nothing to send.
 */
export function utmFromSearch(search: string): { source?: string; medium?: string; campaign?: string } | undefined {
  const params = new URLSearchParams(search);
  const read = (name: keyof typeof UTM_LIMITS): string | undefined => {
    const cleaned = (params.get(name) ?? "").replace(/[^A-Za-z0-9_.-]/g, "").slice(0, UTM_LIMITS[name]);
    return cleaned === "" ? undefined : cleaned;
  };
  const source = read("utm_source");
  const medium = read("utm_medium");
  const campaign = read("utm_campaign");
  if (!source && !medium && !campaign) return undefined;
  return { ...(source ? { source } : {}), ...(medium ? { medium } : {}), ...(campaign ? { campaign } : {}) };
}

/** `mailto:` link for the fallback dialog. The body is encoded and capped by `toMailtoBody`. */
export function mailtoHref(email: string, subject: string, summary: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${toMailtoBody(summary)}`;
}
