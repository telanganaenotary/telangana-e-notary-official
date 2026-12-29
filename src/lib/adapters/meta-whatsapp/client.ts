import "server-only";
import { runBounded } from "@/lib/adapters/shared/deadline";
import { buildSessionMessagePayload, type OutboundReply, type SessionRecipient } from "@/lib/domain/whatsapp/auto-responder";
import {
  buildTemplatePayload,
  normalizeIndianWhatsAppPhone,
  type WhatsAppTemplateName,
} from "@/lib/domain/whatsapp/templates";
import { logger } from "@/lib/logger";
import { WA_ATTEMPT_TIMEOUT_MS, WA_RETRY_BACKOFF_MS } from "@/lib/timeouts";
import { mapWhatsAppError, parseWhatsAppErrorCode } from "./errors";

// Meta WhatsApp Cloud API client (docs/04 A8.3). Native fetch, no SDK.
//   POST https://graph.facebook.com/{apiVersion}/{phoneNumberId}/messages
//   Authorization: Bearer {accessToken}, Content-Type: application/json
//
// - Each attempt has its own deadline (AbortController via runBounded), so Meta latency never holds
//   the serverless function.
// - One retry after a short backoff, ONLY for a network error, a timeout, HTTP 429 or HTTP 5xx.
//   Any other 4xx (132000, 132001, 131047, 190, ...) is final. A retry after a timeout can deliver
//   the message twice if the first request reached Meta; that costs one extra utility message.
// - Never throws. Never logs the token, the recipient, the parameters, Meta's error text or the raw
//   wamid (it embeds the recipient number in base64). Logs: template, state, attempt, HTTP status,
//   Meta code, fbtrace_id and an HMAC of the wamid.

export interface WhatsAppClientConfig {
  readonly accessToken: string | undefined;
  readonly phoneNumberId: string | undefined;
  /** WHATSAPP_API_VERSION, such as `v25.0`. */
  readonly apiVersion: string;
  /** WHATSAPP_TEMPLATE_LANG. `en` for both approved templates. */
  readonly templateLang: string;
}

export interface WhatsAppTemplateRequest {
  /** Recipient in any Indian mobile format; normalised to `91XXXXXXXXXX`. */
  readonly to: string;
  readonly template: WhatsAppTemplateName;
  /** Positional body parameters, in template order. Sanitised again before sending. */
  readonly params: readonly string[];
}

export interface SendWhatsAppOptions {
  /** The caller's deadline or cancellation. Aborting stops the attempt and the retry. */
  readonly signal?: AbortSignal;
  /** Deadline of each attempt. Default WA_ATTEMPT_TIMEOUT_MS (8 s). */
  readonly attemptTimeoutMs?: number;
  /** Wait before the single retry. Default WA_RETRY_BACKOFF_MS (400 ms). */
  readonly retryDelayMs?: number;
  readonly fetch?: typeof fetch;
  /** Injectable for tests. Must resolve early when the signal aborts. */
  readonly sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  /** HMAC for the wamid in logs (LOG_HASH_SECRET). Without it, no message id is logged. */
  readonly hashMessageId?: (messageId: string) => string;
}

export type WhatsAppSendResult =
  | { readonly ok: true; readonly messageId: string }
  | {
      readonly ok: false;
      readonly skipped?: boolean;
      /** `not_configured`, `invalid_recipient`, `aborted`, `timeout`, `network`, `http_<status>`, `no_message_id`, `wa_<code>`, `wa_unknown`, `exception`. */
      readonly reason: string;
      /** Meta `error.code`, when the Graph API returned one. */
      readonly errorCode?: number;
      readonly httpStatus?: number;
      readonly fbTraceId?: string;
    };

type Failure = Extract<WhatsAppSendResult, { ok: false }>;

interface Attempt {
  readonly result: WhatsAppSendResult;
  /** Network error, timeout, HTTP 429 or 5xx: the only failures that are retried. */
  readonly transient: boolean;
}

interface GraphBody {
  readonly messages?: readonly { readonly id?: unknown }[];
  readonly error?: { readonly code?: unknown; readonly fbtrace_id?: unknown };
}

const TRACE_ID = /^[A-Za-z0-9_-]{1,64}$/;

const isTransientStatus = (status: number): boolean => status === 429 || status >= 500;

/** Was this failure transient (network, timeout, 429, 5xx)? Used to mark a DeliveryOutcome retryable. */
export function isTransientFailure(result: Failure): boolean {
  if (result.reason === "timeout" || result.reason === "network") return true;
  return result.httpStatus !== undefined && isTransientStatus(result.httpStatus);
}

const defaultSleep = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });

function traceIdOf(body: GraphBody | null, response: Response): string | undefined {
  const fromBody = body?.error?.fbtrace_id;
  const value = typeof fromBody === "string" ? fromBody : response.headers.get("x-fb-trace-id");
  return typeof value === "string" && TRACE_ID.test(value) ? value : undefined;
}

async function readJson(response: Response): Promise<GraphBody | null> {
  try {
    const parsed: unknown = await response.json();
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) ? (parsed as GraphBody) : null;
  } catch {
    return null; // empty or non-JSON body (an HTML 502 page): decided by the status
  }
}

function interpret(response: Response, body: GraphBody | null): Attempt {
  const status = response.status;
  const id = body?.messages?.[0]?.id;
  if (status >= 200 && status < 300 && typeof id === "string" && id.length > 0) {
    return { result: { ok: true, messageId: id }, transient: false };
  }

  const transient = isTransientStatus(status);
  const fbTraceId = traceIdOf(body, response);
  if (body?.error !== undefined) {
    const errorCode = parseWhatsAppErrorCode(body.error.code);
    const result: Failure = {
      ok: false,
      reason: mapWhatsAppError(errorCode).errorCode,
      httpStatus: status,
      ...(errorCode !== undefined ? { errorCode } : {}),
      ...(fbTraceId ? { fbTraceId } : {}),
    };
    return { result, transient };
  }
  // A 2xx without a message id may still have been sent: never retried.
  const reason = status >= 200 && status < 300 ? "no_message_id" : `http_${status}`;
  return { result: { ok: false, reason, httpStatus: status, ...(fbTraceId ? { fbTraceId } : {}) }, transient };
}

async function attemptOnce(
  url: string,
  init: { readonly headers: Record<string, string>; readonly body: string },
  timeoutMs: number,
  fetchImpl: typeof fetch,
  signal: AbortSignal | undefined,
): Promise<Attempt> {
  try {
    const bounded = await runBounded(
      timeoutMs,
      async (own) => {
        const response = await fetchImpl(url, { method: "POST", headers: init.headers, body: init.body, signal: own });
        return interpret(response, await readJson(response));
      },
      signal,
    );
    if (bounded.kind === "aborted") return { result: { ok: false, reason: "aborted" }, transient: false };
    if (bounded.kind === "timeout") return { result: { ok: false, reason: "timeout" }, transient: true };
    return bounded.value;
  } catch {
    if (signal?.aborted) return { result: { ok: false, reason: "aborted" }, transient: false };
    return { result: { ok: false, reason: "network" }, transient: true };
  }
}

function logOutcome(template: WhatsAppTemplateName | "session_text" | "session_list", result: WhatsAppSendResult, attempt: number, hash?: (id: string) => string): void {
  if (result.ok) {
    let msgHash: string | undefined;
    try {
      msgHash = hash?.(result.messageId).slice(0, 16);
    } catch {
      msgHash = undefined;
    }
    logger.event("wa.sent", { channel: "whatsapp", kind: template, state: "accepted", attempt, msgHash });
    return;
  }
  if (result.skipped) {
    logger.event("wa.skipped", { channel: "whatsapp", kind: template, state: "skipped", reason: result.reason });
    return;
  }
  const action = result.errorCode === undefined ? undefined : mapWhatsAppError(result.errorCode).action;
  logger.event(action === "log_param_format" ? "wa.param_format" : "wa.failed", {
    channel: "whatsapp",
    kind: template,
    state: "failed",
    reason: result.reason,
    code: result.httpStatus,
    tag: action,
    traceId: result.fbTraceId,
    attempt,
  });
}

/**
 * Sends one approved template message. Resolves to a typed result and never rejects: a missing
 * credential or an invalid recipient is `skipped`, every provider problem is `ok: false`.
 */
export async function sendWhatsAppTemplate(
  config: WhatsAppClientConfig,
  request: WhatsAppTemplateRequest,
  options: SendWhatsAppOptions = {},
): Promise<WhatsAppSendResult> {
  const template = request.template;
  try {
    const { accessToken, phoneNumberId } = config;
    if (!accessToken || !phoneNumberId) {
      const result: WhatsAppSendResult = { ok: false, skipped: true, reason: "not_configured" };
      logOutcome(template, result, 0);
      return result;
    }
    const to = normalizeIndianWhatsAppPhone(request.to);
    if (to === null) {
      const result: WhatsAppSendResult = { ok: false, skipped: true, reason: "invalid_recipient" };
      logOutcome(template, result, 0);
      return result;
    }
    if (options.signal?.aborted) return { ok: false, reason: "aborted" };

    const url = `https://graph.facebook.com/${encodeURIComponent(config.apiVersion)}/${encodeURIComponent(phoneNumberId)}/messages`;
    const init = {
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(buildTemplatePayload({ to, template, languageCode: config.templateLang, params: request.params })),
    };
    const fetchImpl = options.fetch ?? ((input, init2) => globalThis.fetch(input, init2));
    const timeoutMs = options.attemptTimeoutMs ?? WA_ATTEMPT_TIMEOUT_MS;

    let attempt = 1;
    let outcome = await attemptOnce(url, init, timeoutMs, fetchImpl, options.signal);
    if (!outcome.result.ok && outcome.transient && !options.signal?.aborted) {
      logger.event("wa.retry", { channel: "whatsapp", kind: template, reason: outcome.result.reason, attempt: 2 });
      await (options.sleep ?? defaultSleep)(options.retryDelayMs ?? WA_RETRY_BACKOFF_MS, options.signal);
      if (options.signal?.aborted) {
        outcome = { result: { ok: false, reason: "aborted" }, transient: false };
      } else {
        attempt = 2;
        outcome = await attemptOnce(url, init, timeoutMs, fetchImpl, options.signal);
      }
    }

    logOutcome(template, outcome.result, attempt, options.hashMessageId);
    return outcome.result;
  } catch {
    // Defensive: nothing above is expected to throw.
    logger.event("wa.failed", { channel: "whatsapp", kind: template, state: "failed", reason: "exception" }, "error");
    return { ok: false, reason: "exception" };
  }
}

/**
 * Sends one free-form message (text or interactive list) inside the 24 h customer service window
 * opened by the customer's own message. `to` is the phone number when known, otherwise `recipient`
 * is the BSUID. Same deadline, retry and logging rules as templates. Never rejects.
 */
export async function sendWhatsAppSessionMessage(
  config: Pick<WhatsAppClientConfig, "accessToken" | "phoneNumberId" | "apiVersion">,
  recipient: SessionRecipient,
  reply: OutboundReply,
  options: SendWhatsAppOptions = {},
): Promise<WhatsAppSendResult> {
  const kind = reply.kind === "text" ? "session_text" : "session_list";
  try {
    const { accessToken, phoneNumberId } = config;
    if (!accessToken || !phoneNumberId) {
      const result: WhatsAppSendResult = { ok: false, skipped: true, reason: "not_configured" };
      logOutcome(kind, result, 0);
      return result;
    }
    const payload = buildSessionMessagePayload(recipient, reply);
    if (!payload) {
      const result: WhatsAppSendResult = { ok: false, skipped: true, reason: "invalid_recipient" };
      logOutcome(kind, result, 0);
      return result;
    }
    if (options.signal?.aborted) return { ok: false, reason: "aborted" };

    const url = `https://graph.facebook.com/${encodeURIComponent(config.apiVersion)}/${encodeURIComponent(phoneNumberId)}/messages`;
    const init = { headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" }, body: JSON.stringify(payload) };
    const fetchImpl = options.fetch ?? ((input, init2) => globalThis.fetch(input, init2));
    const timeoutMs = options.attemptTimeoutMs ?? WA_ATTEMPT_TIMEOUT_MS;

    let attempt = 1;
    let outcome = await attemptOnce(url, init, timeoutMs, fetchImpl, options.signal);
    if (!outcome.result.ok && outcome.transient && !options.signal?.aborted) {
      await (options.sleep ?? defaultSleep)(options.retryDelayMs ?? WA_RETRY_BACKOFF_MS, options.signal);
      if (!options.signal?.aborted) {
        attempt = 2;
        outcome = await attemptOnce(url, init, timeoutMs, fetchImpl, options.signal);
      }
    }
    logOutcome(kind, outcome.result, attempt, options.hashMessageId);
    return outcome.result;
  } catch {
    logger.event("wa.failed", { channel: "whatsapp", kind, state: "failed", reason: "exception" }, "error");
    return { ok: false, reason: "exception" };
  }
}