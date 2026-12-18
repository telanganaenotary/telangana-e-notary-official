// Meta Cloud API error mapping (docs/04 A8.6). Pure: no imports, safe anywhere.
//
// `errorCode` goes into DeliveryOutcome and logs (`wa_131056`). `retryable` is the one-retry rule
// the dispatch applies in Stage 2. `action` names what the caller should do besides report it.
// An unknown code is a permanent failure: a blind retry could send a paid message twice.

export type WhatsAppAction =
  /** Bug in the parameter encoder: log `wa.param_format`. */
  | "log_param_format"
  /** Template and code out of sync, or template missing or not approved: check the env template name. */
  | "check_template"
  /** Template paused or disabled for quality: warn the admin by email and stop customer sends for 24 h. */
  | "disable_customer_24h"
  /** Token expired or lacking permission: email the admin "WhatsApp token invalid" (once per day). */
  | "alert_token_invalid"
  /** Temporary or rate limit: the dispatch retries once after 7 s. */
  | "retry_once"
  /** Not expected for template messages: log it. */
  | "log_only"
  /** Nothing to do. */
  | "none";

export interface WhatsAppErrorInfo {
  readonly errorCode: string;
  readonly retryable: boolean;
  readonly action: WhatsAppAction;
}

const info = (code: number, retryable: boolean, action: WhatsAppAction): WhatsAppErrorInfo => ({
  errorCode: `wa_${code}`,
  retryable,
  action,
});

const TABLE: ReadonlyMap<number, WhatsAppErrorInfo> = new Map([
  [132018, info(132018, false, "log_param_format")],
  [132000, info(132000, false, "check_template")],
  [132001, info(132001, false, "check_template")],
  [132012, info(132012, false, "check_template")],
  [132015, info(132015, false, "disable_customer_24h")],
  [132016, info(132016, false, "disable_customer_24h")],
  [131026, info(131026, false, "none")],
  [131056, info(131056, true, "retry_once")],
  [130429, info(130429, true, "retry_once")],
  [131048, info(131048, true, "retry_once")],
  [131047, info(131047, false, "log_only")],
  [190, info(190, false, "alert_token_invalid")],
  [10, info(10, false, "alert_token_invalid")],
  [200, info(200, false, "alert_token_invalid")],
  [131000, info(131000, true, "retry_once")],
  [1, info(1, true, "retry_once")],
  [2, info(2, true, "retry_once")],
]);

/** Maps the `error.code` of a Graph API response. Accepts a number or a numeric string. */
export function mapWhatsAppError(code: unknown): WhatsAppErrorInfo {
  const numeric = typeof code === "string" && /^\d{1,7}$/.test(code.trim()) ? Number(code) : code;
  if (typeof numeric === "number") {
    const known = TABLE.get(numeric);
    if (known) return known;
  }
  return { errorCode: "wa_unknown", retryable: false, action: "log_only" };
}
