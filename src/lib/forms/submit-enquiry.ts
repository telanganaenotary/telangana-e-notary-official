import { EnquiryResponse } from "@/lib/domain/enquiry/schema";
import { CLIENT_TIMEOUT_MS } from "@/lib/timeouts";

// Browser side of POST /api/enquiry (docs/01 A6, docs/03 A5.4). Client-safe: no server modules.
//
// - One request is aborted after CLIENT_TIMEOUT_MS (20 s).
// - A transport failure (network error, timeout, or a body that is not an EnquiryResponse, such as a
//   gateway error page) is retried ONCE, with the same body and so the same idempotencyKey. The server
//   answers a replay of an accepted request with the stored 200, so a retry never creates a second lead.
// - A second transport failure becomes `{ ok: false, state: "network" }`.
// - Every answer the server sends in the documented shape is returned as it is, whatever the status.

export const ENQUIRY_ENDPOINT = "/api/enquiry";
/** Pause before the single automatic retry. */
export const RETRY_DELAY_MS = 800;

/** What the browser sends. The server is authoritative and re-parses it with the full schema. */
export interface EnquiryPayload {
  readonly meta: { readonly idempotencyKey: string };
  readonly [key: string]: unknown;
}

export interface NetworkFailure {
  readonly ok: false;
  readonly state: "network";
}

export type SubmitResult = EnquiryResponse | NetworkFailure;

export interface SubmitOptions {
  /** For tests. Defaults to the global `fetch`. */
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
  readonly retryDelayMs?: number;
  readonly endpoint?: string;
}

const NETWORK: NetworkFailure = { ok: false, state: "network" };

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** One attempt. `null` means a transport failure that may be retried. */
async function attempt(fetchImpl: typeof fetch, endpoint: string, body: string, timeoutMs: number): Promise<EnquiryResponse | null> {
  try {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      cache: "no-store",
      credentials: "same-origin",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const parsed = EnquiryResponse.safeParse(await response.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null; // network error, abort, or a body that is not JSON
  }
}

export async function submitEnquiry(payload: EnquiryPayload, options: SubmitOptions = {}): Promise<SubmitResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const endpoint = options.endpoint ?? ENQUIRY_ENDPOINT;
  const timeoutMs = options.timeoutMs ?? CLIENT_TIMEOUT_MS;
  // Serialised once: the retry sends byte-identical content, including the idempotencyKey.
  const body = JSON.stringify(payload);

  const first = await attempt(fetchImpl, endpoint, body, timeoutMs);
  if (first) return first;

  await wait(options.retryDelayMs ?? RETRY_DELAY_MS);
  const second = await attempt(fetchImpl, endpoint, body, timeoutMs);
  return second ?? NETWORK;
}
