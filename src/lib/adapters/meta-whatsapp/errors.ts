// Meta Cloud API error mapping (docs/04 A8.6). Pure: no imports, safe anywhere.
//
// `errorCode` goes into DeliveryOutcome and logs (`wa_131056`). `action` names what the operator
// should do about it; it is logged as `tag`. Retrying is NOT decided here: the Graph API client
// retries once only on a network error, a timeout, HTTP 429 or HTTP 5xx, and never on another 4xx,
// whatever the Meta code (src/lib/adapters/meta-whatsapp/client.ts).

export type WhatsAppAction =
  /** Bug in the parameter encoder: log `wa.param_format`. */
  | "log_param_format"
  /** Template and code out of sync, or template missing or not approved in this language. */
  | "check_template"
  /** Template paused or disabled for quality: review it in WhatsApp Manager. */
  | "template_quality"
  /** Token expired or lacking permission: replace WHATSAPP_ACCESS_TOKEN. */
  | "alert_token_invalid"
  /** Rate limit or temporary Meta fault. Retried only when it came with HTTP 429 or 5xx. */
  | "transient"
  /** Not expected for template messages: log it. */
  | "log_only"
  /** Nothing to do. */
  | "none";

export interface WhatsAppErrorInfo {
  readonly errorCode: string;
  readonly action: WhatsAppAction;
}

const info = (code: number, action: WhatsAppAction): WhatsAppErrorInfo => ({ errorCode: `wa_${code}`, action });

const TABLE: ReadonlyMap<number, WhatsAppErrorInfo> = new Map([
  [132018, info(132018, "log_param_format")],
  [132000, info(132000, "check_template")],
  [132001, info(132001, "check_template")],
  [132012, info(132012, "check_template")],
  [132015, info(132015, "template_quality")],
  [132016, info(132016, "template_quality")],
  [131026, info(131026, "none")],
  [131056, info(131056, "transient")],
  [130429, info(130429, "transient")],
  [131048, info(131048, "transient")],
  [131047, info(131047, "log_only")],
  [190, info(190, "alert_token_invalid")],
  [10, info(10, "alert_token_invalid")],
  [200, info(200, "alert_token_invalid")],
  [131000, info(131000, "transient")],
  [1, info(1, "transient")],
  [2, info(2, "transient")],
]);

/** The numeric `error.code` of a Graph API response, from a number or a numeric string. */
export function parseWhatsAppErrorCode(code: unknown): number | undefined {
  const numeric = typeof code === "string" && /^\d{1,7}$/.test(code.trim()) ? Number(code) : code;
  return typeof numeric === "number" && Number.isInteger(numeric) && numeric > 0 ? numeric : undefined;
}

/** Maps the `error.code` of a Graph API response. Accepts a number or a numeric string. */
export function mapWhatsAppError(code: unknown): WhatsAppErrorInfo {
  const numeric = parseWhatsAppErrorCode(code);
  const known = numeric === undefined ? undefined : TABLE.get(numeric);
  return known ?? { errorCode: "wa_unknown", action: "log_only" };
}
