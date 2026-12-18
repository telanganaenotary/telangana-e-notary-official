import "server-only";
import { after, NextResponse, type NextRequest } from "next/server";
import { getEnquiryDeps } from "@/lib/container";
import { classifyInbound, type InboundEvent } from "@/lib/domain/whatsapp/inbound";
import { getServerEnv } from "@/lib/env/server";
import { hmacSha256Hex, sha256Hex, timingSafeEqualHex } from "@/lib/hash";
import { readBodyWithLimit } from "@/lib/http/read-body";
import { logger } from "@/lib/logger";
import { formatInternational } from "@/lib/phone";
import { STAGE2_PROVIDER_MS } from "@/lib/timeouts";

// Minimal inbound WhatsApp webhook (docs/04 A8.5). Meta delivers STOP and customer replies only here.
// All payload parsing lives in src/lib/domain/whatsapp/inbound.ts. Imports are limited to next/* and
// src/lib/** (tech.md A8). A validly signed request always gets a fast 200, so Meta does not retry.
export const maxDuration = 15;

/** Meta webhook payloads are a few KB. 256 KB leaves a wide margin and still bounds memory. */
const MAX_WEBHOOK_BODY_BYTES = 256 * 1024;

const PLAIN = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const CHALLENGE = /^[A-Za-z0-9_-]{1,200}$/;
const SIGNATURE = /^sha256=([0-9a-f]{64})$/i;

const empty = (status: number): NextResponse => new NextResponse(null, { status, headers: { "Cache-Control": "no-store" } });

/** Digest both sides first so the comparison length never depends on the secret. */
const tokensMatch = (given: string, expected: string): boolean => timingSafeEqualHex(sha256Hex(given), sha256Hex(expected));

// Hub verification: Meta calls this once when the webhook is saved in the app dashboard.
export function GET(request: NextRequest): NextResponse {
  const expected = getServerEnv().WHATSAPP_VERIFY_TOKEN;
  if (!expected) {
    logger.event("wa.webhook.rejected", { reason: "not_configured", code: 503 });
    return empty(503);
  }

  const params = request.nextUrl.searchParams;
  const challenge = params.get("hub.challenge") ?? "";
  if (params.get("hub.mode") !== "subscribe" || !tokensMatch(params.get("hub.verify_token") ?? "", expected)) {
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
  const secret = getServerEnv().WHATSAPP_APP_SECRET;
  if (!secret) {
    logger.event("wa.webhook.rejected", { reason: "not_configured", code: 503 });
    return empty(503);
  }

  const body = await readBodyWithLimit(request, MAX_WEBHOOK_BODY_BYTES);
  if (!body.ok) {
    logger.event("wa.webhook.rejected", { reason: body.reason, code: body.reason === "too_large" ? 413 : 400 });
    return empty(body.reason === "too_large" ? 413 : 400);
  }

  // HMAC-SHA256 of the raw bytes, compared in constant time.
  const given = SIGNATURE.exec(request.headers.get("x-hub-signature-256") ?? "")?.[1];
  if (!given || !timingSafeEqualHex(given.toLowerCase(), hmacSha256Hex(secret, body.bytes))) {
    logger.event("wa.webhook.rejected", { reason: "signature", code: 401 });
    return empty(401);
  }

  let events: InboundEvent[] = [];
  try {
    events = classifyInbound(JSON.parse(body.text));
  } catch {
    // Validly signed but not JSON: nothing to do, and a non-200 would only make Meta retry.
    logger.event("wa.webhook.rejected", { reason: "json", code: 200 });
  }

  const deps = getEnquiryDeps();

  // Opt-outs are stored before answering: a lost STOP means a message to someone who refused.
  for (const event of events) {
    if (event.kind !== "stop") continue;
    // Digits only, the same form the pipeline reads (`toMetaTo`), so both sides hash the same string.
    const stored = await deps.kv.setIfAbsent(`wa:optout:${deps.hmac(event.from)}`, "1");
    logger.event("wa.optout", stored === "degraded" ? { state: "degraded", degraded: true } : { state: "stored" }, stored === "degraded" ? "error" : "warn");
  }

  // Everything else happens after the response is sent.
  after(async () => {
    for (const event of events) {
      if (event.kind === "status") {
        logger.event("wa.status", { state: event.status, code: event.errorCode });
      } else if (event.kind === "text") {
        await forward(event, deps);
      }
    }
  });

  return NextResponse.json({}, { status: 200, headers: { "Cache-Control": "no-store" } });
}

/** Plain-text email to ADMIN_ALERT_EMAIL, no BCC. The gateway never throws. */
async function forward(event: Extract<InboundEvent, { kind: "text" }>, deps: ReturnType<typeof getEnquiryDeps>): Promise<void> {
  const outcome = await deps.email.send(
    {
      channel: "email",
      template: "admin-wa-reply",
      to: deps.config.adminEmails,
      idempotencyKey: `wa-reply:${event.messageId}`.slice(0, 200),
      data: { from: formatInternational(`+${event.from}`), text: event.text },
    },
    AbortSignal.timeout(STAGE2_PROVIDER_MS),
  );
  logger.event("wa.reply.forwarded", {
    channel: "email",
    outcome: outcome.state,
    reason: outcome.state === "skipped" ? outcome.reason : outcome.state === "failed" ? outcome.errorCode : undefined,
  });
}
