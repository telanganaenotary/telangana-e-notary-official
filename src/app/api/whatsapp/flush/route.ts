import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { getWhatsAppInboundDeps } from "@/lib/container";
import { flushSenderDigest, parseFlushJob } from "@/lib/domain/whatsapp/inbound-pipeline";
import { readBodyWithLimit } from "@/lib/http/read-body";
import { logger } from "@/lib/logger";
import { WA_FLUSH_BUDGET_MS } from "@/lib/timeouts";

// QStash callback: emails one debounced digest of a sender's buffered WhatsApp messages
// (docs/04 A8.5). Only QStash can call it: the `Upstash-Signature` JWT is verified over the raw body
// and this exact URL. Under Cache Components the `runtime` and `dynamic` segment exports are not
// supported; this POST handler is always dynamic on the default Node.js runtime. /api is disallowed
// in robots.txt.
//
// Status codes are chosen for QStash's retries: 200 for done or deliberately skipped (empty buffer,
// daily cap), 500 only when a retry can help (store outage, email failed and the batch was restored).
export const maxDuration = 30;

const MAX_BODY_BYTES = 4 * 1024;
const NO_STORE = { "Cache-Control": "no-store" };


const json = (status: number, body: Record<string, unknown>): NextResponse => NextResponse.json(body, { status, headers: NO_STORE });

export async function POST(request: NextRequest): Promise<NextResponse> {
  const deps = getWhatsAppInboundDeps();
  if (!deps.verifier) {
    logger.event("wa.flush.rejected", { reason: "not_configured", code: 503 });
    return json(503, { ok: false });
  }

  const body = await readBodyWithLimit(request, MAX_BODY_BYTES);
  if (!body.ok) {
    logger.event("wa.flush.rejected", { reason: body.reason, code: body.reason === "too_large" ? 413 : 400 });
    return json(body.reason === "too_large" ? 413 : 400, { ok: false });
  }
  if (!(await deps.verifier.verify(request.headers.get("upstash-signature"), body.text))) {
    logger.event("wa.flush.rejected", { reason: "signature", code: 401 });
    return json(401, { ok: false });
  }

  const job = parseFlushJob(body.text);
  if (!job) {
    logger.event("wa.flush.rejected", { reason: "body", code: 400 });
    return json(400, { ok: false });
  }

  const outcome = await flushSenderDigest(deps, job.senderId, AbortSignal.timeout(WA_FLUSH_BUDGET_MS));
  switch (outcome.status) {
    case "sent":
      return json(200, { ok: true, sent: outcome.count });
    case "empty":
      return json(200, { ok: true, skipped: "empty" });
    case "capped":
      return json(200, { ok: true, skipped: outcome.reason });
    case "skipped":
      return json(200, { ok: true, skipped: outcome.reason });
    case "store_unavailable":
      return json(500, { ok: false, retry: true });
    case "email_failed":
      return json(500, { ok: false, retry: outcome.restored });
  }
}
