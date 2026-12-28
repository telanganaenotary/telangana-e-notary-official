// Approved Meta WhatsApp utility templates (docs/04 A8.2, A8.3). Pure TypeScript, no imports: used by
// the dispatch, the env parser and the Graph API client, and safe in any bundle.
//
// The template names are code constants, not env vars, because each name is tied to its positional
// parameter count. Sending 4 parameters to a template approved with 6 fails with Meta error 132000.

export const WA_TEMPLATES = {
  /** Admin alert. Body {{1}} name, {{2}} phone, {{3}} service, {{4}} details. */
  adminAlert: "admin_new_enquiry_alert",
  /**
   * Visitor confirmation. Body {{1}} name, {{2}} service, {{3}} reference. Its static "Call Support"
   * phone button is configured in WhatsApp Manager, so no `button` component is ever sent.
   */
  visitorConfirmation: "visitor_enquiry_confirmation",
} as const;

export type WhatsAppTemplateName = (typeof WA_TEMPLATES)[keyof typeof WA_TEMPLATES];

/** Default `WHATSAPP_TEMPLATE_LANG`. Both templates are approved in `en`; `en_US` fails with 132001. */
export const WA_DEFAULT_TEMPLATE_LANG = "en";
/** Default `WHATSAPP_API_VERSION`. */
export const WA_DEFAULT_API_VERSION = "v25.0";

/** Per-parameter limits. 80 + 40 + 80 + 200 keeps the rendered body well under Meta's 1,024 characters. */
export const WA_PARAM_MAX = { name: 80, phone: 40, service: 80, details: 200, ref: 40 } as const;

export const WA_FALLBACK_TEXT = "Not provided";
export const WA_FALLBACK_SERVICE = "General Notary Enquiry";
export const WA_FALLBACK_DETAILS = "No additional details provided";

const ELLIPSIS = "\u2026";
// C0/C1 controls (tab and line breaks included), bidi overrides/isolates and zero-width characters.
// ZWNJ and ZWJ are kept: Telugu and Devanagari conjuncts need them.
const CONTROLS = /[\u0000-\u001F\u007F-\u009F\u2028\u2029]/g;
const INVISIBLE_AND_BIDI = /[\u202A-\u202E\u2066-\u2069\u200B\u2060\uFEFF]/g;

export interface SanitizeParamOptions {
  /** Maximum length in code points, ellipsis included. Default 80. */
  readonly max?: number;
  /** Returned when nothing is left after cleaning. Default "Not provided". */
  readonly fallback?: string;
}

/**
 * One WhatsApp template body parameter. Meta rejects a parameter that is empty or contains `\n`, `\r`,
 * `\t` or more than 4 consecutive spaces (error 132018). This removes every control character
 * (replaced by a space, so words are not glued together), strips `{{` and `}}`, collapses every
 * whitespace run to one space, trims, and cuts to `max` code points with an ellipsis. An empty result
 * becomes the fallback. Never throws, whatever the input type.
 */
export function sanitizeTemplateParam(value: unknown, options: SanitizeParamOptions = {}): string {
  const max = Math.max(1, Math.floor(options.max ?? WA_PARAM_MAX.name));
  const fallback = options.fallback ?? WA_FALLBACK_TEXT;

  let text = typeof value === "string" ? value : typeof value === "number" && Number.isFinite(value) ? String(value) : "";
  text = text.normalize("NFC").replace(CONTROLS, " ").replace(INVISIBLE_AND_BIDI, "");
  // Stripping one pair can join neighbours into a new pair ("{{{{"), so repeat until stable.
  for (let previous = ""; previous !== text; ) {
    previous = text;
    text = text.replace(/\{\{|\}\}/g, "");
  }
  text = text.replace(/\s+/g, " ").trim();

  const points = Array.from(text);
  if (points.length > max) {
    text = max === 1 ? ELLIPSIS : points.slice(0, max - 1).join("").trimEnd() + ELLIPSIS;
  }
  return text.length > 0 ? text : fallback;
}

const INDIAN_MOBILE = /^[6-9]\d{9}$/;

/**
 * An Indian mobile number as Meta's `to` value, `91XXXXXXXXXX`, or null. Accepts the 10-digit number,
 * a trunk `0`, a `91` / `+91` / `0091` prefix, and spaces, hyphens or brackets in any of them.
 * Returns null for landlines, other lengths, anything not starting with 6 to 9, and any other
 * international prefix: `+65 8123 4567` is 10 digits starting with 6, but it is a Singapore number.
 */
export function normalizeIndianWhatsAppPhone(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const trimmed = input.trim();
  if (trimmed.length === 0 || trimmed.length > 24) return null;

  let digits = trimmed.replace(/\D/g, "");
  const international = trimmed.startsWith("+") || digits.startsWith("00");
  if (digits.startsWith("00")) digits = digits.slice(2);

  if (international) {
    if (!digits.startsWith("91")) return null;
    digits = digits.slice(2);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  return INDIAN_MOBILE.test(digits) ? `91${digits}` : null;
}

/** `+91 XXXXXXXXXX` for an Indian mobile (the admin alert's phone format), or null. */
export function formatIndianWhatsAppPhone(input: unknown): string | null {
  const normalized = normalizeIndianWhatsAppPhone(input);
  return normalized === null ? null : `+91 ${normalized.slice(2)}`;
}

export interface AdminAlertFields {
  readonly name: string;
  /** Human-readable, such as `+91 XXXXXXXXXX`. */
  readonly phone: string;
  readonly service: string | undefined;
  readonly details: string | undefined;
}

/** The 4 positional parameters of `admin_new_enquiry_alert`, in template order. */
export function adminAlertParams(fields: AdminAlertFields): readonly [string, string, string, string] {
  return [
    sanitizeTemplateParam(fields.name, { max: WA_PARAM_MAX.name }),
    sanitizeTemplateParam(fields.phone, { max: WA_PARAM_MAX.phone }),
    sanitizeTemplateParam(fields.service, { max: WA_PARAM_MAX.service, fallback: WA_FALLBACK_SERVICE }),
    sanitizeTemplateParam(fields.details, { max: WA_PARAM_MAX.details, fallback: WA_FALLBACK_DETAILS }),
  ];
}

export interface VisitorConfirmationFields {
  readonly name: string;
  readonly service: string | undefined;
  readonly ref: string;
}

/** The 3 positional parameters of `visitor_enquiry_confirmation`, in template order. */
export function visitorConfirmationParams(fields: VisitorConfirmationFields): readonly [string, string, string] {
  return [
    sanitizeTemplateParam(fields.name, { max: WA_PARAM_MAX.name }),
    sanitizeTemplateParam(fields.service, { max: WA_PARAM_MAX.service, fallback: WA_FALLBACK_SERVICE }),
    sanitizeTemplateParam(fields.ref, { max: WA_PARAM_MAX.ref }),
  ];
}

export interface TemplatePayload {
  readonly messaging_product: "whatsapp";
  readonly recipient_type: "individual";
  readonly to: string;
  readonly type: "template";
  readonly template: {
    readonly name: string;
    readonly language: { readonly code: string };
    readonly components: readonly [
      { readonly type: "body"; readonly parameters: readonly { readonly type: "text"; readonly text: string }[] },
    ];
  };
}

/**
 * The Graph API body for a template message. Only a `body` component: both templates have no header
 * variables, and the visitor template's static phone button must not be sent as a component.
 * Every parameter is sanitised again here (idempotent), so nothing Meta rejects can reach it.
 */
export function buildTemplatePayload(input: {
  readonly to: string;
  readonly template: WhatsAppTemplateName;
  readonly languageCode: string;
  readonly params: readonly string[];
}): TemplatePayload {
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: input.to,
    type: "template",
    template: {
      name: input.template,
      language: { code: input.languageCode },
      components: [
        {
          type: "body",
          parameters: input.params.map((text) => ({
            type: "text" as const,
            text: sanitizeTemplateParam(text, { max: WA_PARAM_MAX.details }),
          })),
        },
      ],
    },
  };
}
