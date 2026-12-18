import "server-only";
import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { parseBody } from "next-sanity/webhook";
import {
  CORE_SERVICES_TAG,
  MAX_WEBHOOK_BODY_BYTES,
  RevalidatePayload,
  coreServiceTag,
  isStaleSignature,
} from "@/lib/domain/services/revalidate-payload";
import { getServerEnv } from "@/lib/env/server";
import { logger } from "@/lib/logger";

// Sanity webhook "core-services-revalidate" (docs/04 A3). POST only: Next answers other methods 405.
// Imports are limited to next/*, server-only, next-sanity/webhook and src/lib/** (tech.md A8).
// No segment config other than maxDuration is allowed under Cache Components.
export const maxDuration = 15;

const reject = (status: 400 | 401 | 413 | 415 | 503, reason: string) => {
  logger.event("webhook.rejected", { reason, code: status });
  return NextResponse.json({}, { status });
};

export async function POST(request: NextRequest): Promise<NextResponse> {
  const secret = getServerEnv().SANITY_WEBHOOK_SECRET;
  if (!secret) return reject(503, "not_configured");

  if (!/^application\/json\b/i.test(request.headers.get("content-type") ?? "")) return reject(415, "content_type");

  // Sanity always sends Content-Length. A missing or oversized value is refused before the body is read.
  const lengthHeader = request.headers.get("content-length");
  if (lengthHeader === null || !/^\d{1,10}$/.test(lengthHeader)) return reject(413, "length_unknown");
  if (Number(lengthHeader) > MAX_WEBHOOK_BODY_BYTES) return reject(413, "too_large");

  const signatureHeader = request.headers.get("sanity-webhook-signature");

  // Third argument: wait for Content Lake eventual consistency before the tags are expired.
  const { isValidSignature, body } = await parseBody<unknown>(request, secret, true);
  if (isValidSignature !== true) return reject(401, "signature");
  if (isStaleSignature(signatureHeader, Date.now())) return reject(401, "stale");

  const parsed = RevalidatePayload.safeParse(body);
  if (!parsed.success) return reject(400, "payload");

  const tags = [CORE_SERVICES_TAG, coreServiceTag(parsed.data.key)];
  for (const tag of tags) revalidateTag(tag, { expire: 0 });

  logger.event("webhook.revalidated", { tag: tags.join(","), service: parsed.data.key });
  // Never echo the request body.
  return NextResponse.json({ revalidated: tags });
}
