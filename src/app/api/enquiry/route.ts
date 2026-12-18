import "server-only";
import { after, NextResponse, type NextRequest } from "next/server";
import { getEnquiryDeps } from "@/lib/container";
import { handleEnquiry, MAX_BODY_BYTES } from "@/lib/domain/enquiry/pipeline";
import { readBodyWithLimit } from "@/lib/http/read-body";

// POST /api/enquiry (docs/04 A4.1, A9). Wiring only: the pipeline is `handleEnquiry`. The consent
// notice hash (`noticeTextSha256`) and every hasher come in through `getEnquiryDeps()`.
// POST only: Next answers other methods 405. `after()` shares maxDuration (docs/04 A9).
export const maxDuration = 60;

export async function POST(request: NextRequest): Promise<NextResponse> {
  // The cap applies to bytes actually read, not only to Content-Length. When it is exceeded the pipeline
  // gets an empty body and an oversized length, and answers 413 without parsing anything.
  const body = await readBodyWithLimit(request, MAX_BODY_BYTES);
  const headerLength = request.headers.get("content-length");
  const declaredLength = headerLength !== null && /^\d{1,10}$/.test(headerLength) ? Number(headerLength) : null;

  const result = await handleEnquiry(
    {
      contentType: request.headers.get("content-type"),
      contentLength: body.ok ? declaredLength : MAX_BODY_BYTES + 1,
      origin: request.headers.get("origin"),
      forwardedFor: request.headers.get("x-forwarded-for"),
      rawBody: body.ok ? body.text : "",
    },
    getEnquiryDeps(),
  );

  // Stage 2 (customer email and WhatsApp) runs only after a fresh 200, and never rejects.
  if (result.stage2) after(result.stage2);

  return NextResponse.json(result.body, { status: result.status, headers: { ...result.headers } });
}
