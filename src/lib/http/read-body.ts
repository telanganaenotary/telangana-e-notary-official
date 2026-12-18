import "server-only";

// Reads a request body with a hard cap on the UTF-8 bytes actually received (docs/04 A4.1, A8.5).
// `Content-Length` is only a hint: a chunked or lying client is still stopped at `maxBytes`, and the
// stream is cancelled so nothing more is buffered.

export type BodyRead =
  | { readonly ok: true; readonly bytes: Uint8Array; readonly text: string }
  | { readonly ok: false; readonly reason: "too_large" | "unreadable" };

const DECODER = new TextDecoder("utf-8");

export async function readBodyWithLimit(request: Request, maxBytes: number): Promise<BodyRead> {
  const header = request.headers.get("content-length");
  if (header !== null && /^\d{1,15}$/.test(header) && Number(header) > maxBytes) {
    return { ok: false, reason: "too_large" };
  }
  if (!request.body) return { ok: true, bytes: new Uint8Array(0), text: "" };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, reason: "too_large" };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, reason: "unreadable" };
  }

  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, bytes, text: DECODER.decode(bytes) };
}
