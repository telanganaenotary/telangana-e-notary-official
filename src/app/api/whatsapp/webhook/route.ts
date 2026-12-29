import "server-only";
import { after, NextResponse, type NextRequest } from "next/server";
import { getWhatsAppInboundDeps } from "@/lib/container";
import { classifyInbound } from "@/lib/domain/whatsapp/inbound";
import { extractInboundMessages, type InboundMessage } from "@/lib/domain/whatsapp/inbound-messages";
import { acceptInboundMessages, runInboundFollowUps } from "@/lib/domain/whatsapp/inbound-pipeline";
import { secretsEqual, verifyMetaSignature } from "@/lib/domain/whatsapp/webhook-security";
import { getServerEnv } from "@/lib/env/server";
import { readBodyWithLimit } from "@/lib/http/read-body";
import { logger } from "@/lib/logger";
import { WA_INBOUND_FOLLOWUP_MS } from "@/lib/timeouts";

// Inbound WhatsApp Cloud API webhook (docs/04 A8.5). Customer messages are deduplicated, buffered in
// Redis and emailed as one debounced digest per sender (QStash calls /api/whatsapp/flush). Automated
// replies are static rules (src/lib/domain/whatsapp/auto-responder.ts). STOP is stored as an opt-out.
//
// A validly signed request always gets a fast 200, so Meta does not retry: every downstream failure
// (Redis, QStash, Resend, Graph API) is isolated and logged. Under Cache Components the `runtime` and
// `dynamic` segment exports are not supported; this handler reads the request, so it is always
// dynamic and runs on the default Node.js runtime. /api is disallowed in robots.txt.
export const maxDuration = 15;

/** Meta webhook payloads are a few KB. 256 KB leaves a wide margin and still bounds memory. */
const MAX_WEBHOOK_BODY_BYTES = 256 * 1024;

const NO_STORE = { "Cache-Control": "no-store" };
const PLAIN = { "Content-Type": "text/plain; charset=utf-8", ...NO_STORE, "X-Content-Type-Options": "nosniff" };
const CHALLENGE = /^[A-Za-z0-9_-]{1,200}$/;

const empty = (status: number): NextResponse => new NextResponse(null, { status, headers: NO_STORE });
const ok = (): NextResponse => NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });

// Hub verification: Meta calls this once when the webhook is saved in the app dashboard.
export function GET(request: NextRequest): NextResponse {
  const expected = getServerEnv().WHATSAPP_VERIFY_TOKEN;
  if (!expected) {
    logger.event("wa.webhook.rejected", { reason: "not_configured", code: 503 });
    return empty(503);
  }

  const params = request.nextUrl.searchParams;
  const challenge = params.get("hub.challenge") ?? "";
  if (params.get("hub.mode") !== "subscribe" || !secretsEqual(params.get("hub.verify_token") ?? "", expected)) {
    logger.event("wa.webhook.rejected", { reason: "verify_token", code: 403 });
    return empty(403);
  }
  if (!CHALLENGE.test(challenge)) {
    logger.event("wa.webhook.rejected", { reason: "challenge", code: 400 });
    return empty(400);
  }
  return new NextResponse(challenge, { status: 200, headers: PLAIN });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const env = getServerEnv();
  const secret = env.WHATSAPP_APP_SECRET;
  if (!secret) {
    logger.event("wa.webhook.rejected", { reason: "not_configured", code: 503 });
    return empty(503);
  }

  // The raw body first: the signature covers the exact bytes Meta sent.
  const body = await readBodyWithLimit(request, MAX_WEBHOOK_BODY_BYTES);
  if (!body.ok) {
    logger.event("wa.webhook.rejected", { reason: body.reason, code: body.reason === "too_large" ? 413 : 400 });
    return empty(body.reason === "too_large" ? 413 : 400);
  }
  if (!verifyMetaSignature(body.bytes, request.headers.get("x-hub-signature-256"), secret)) {
    logger.event("wa.webhook.rejected", { reason: "signature", code: 401 });
    return empty(401);
  }

  let json: unknown;
  try {
    json = JSON.parse(body.text);
  } catch {
    // Validly signed but not JSON: nothing to do, and a non-200 would only make Meta retry.
    logger.event("wa.webhook.rejected", { reason: "json", code: 200 });
    return ok();
  }

  const statuses = classifyInbound(json).filter((event) => event.kind === "status");
  let messages: InboundMessage[] = [];
  try {
    messages = extractInboundMessages(json, { senderPhone: env.WHATSAPP_SENDER_PHONE });
  } catch {
    logger.event("wa.webhook.rejected", { reason: "parse", code: 200 }, "error");
  }

  if (statuses.length > 0) {
    after(() => {
      for (const event of statuses) logger.event("wa.status", { state: event.status, code: event.errorCode });
    });
  }
  // Delivery receipts only: no Redis, no QStash, no replies.
  if (messages.length === 0) return ok();

  try {
    const deps = getWhatsAppInboundDeps();
    const plan = await acceptInboundMessages(deps, messages);
    if (plan.replies.length > 0 || plan.inlineFlushes.length > 0 || plan.forwards.length > 0) {
      after(() => runInboundFollowUps(deps, plan, AbortSignal.timeout(WA_INBOUND_FOLLOWUP_MS)));
    }
  } catch {
    // Defensive (the pipeline does not throw): Meta still gets its 200.
    logger.event("wa.inbound.failed", { channel: "whatsapp", reason: "exception" }, "error");
  }
  return ok();
}
