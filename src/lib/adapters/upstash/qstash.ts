import "server-only";
import { runBounded } from "@/lib/adapters/shared/deadline";
import { logger } from "@/lib/logger";
import type { DigestFlushJob, DigestScheduler, FlushSignatureVerifier } from "@/lib/ports/whatsapp-inbound";
import { QSTASH_MS } from "@/lib/timeouts";

// Upstash QStash: one delayed POST to /api/whatsapp/flush per debounce window, and verification of
// the `Upstash-Signature` on that callback (docs/04 A8.5). The SDK is loaded with import() on first
// use, so a build or a request without QStash variables never evaluates it. Never throws; logs carry
// the operation and reason only.

type QStashModule = typeof import("@upstash/qstash");

let sdk: Promise<QStashModule> | undefined;
const loadSdk = (): Promise<QStashModule> => (sdk ??= import("@upstash/qstash"));

/** Delivery retries QStash makes when the flush answers non-2xx (store outage, email failure). */
export const FLUSH_RETRIES = 3;

export interface QStashDigestSchedulerOptions {
  readonly token: string;
  /** Absolute https URL of /api/whatsapp/flush on the canonical origin. */
  readonly flushUrl: string;
  readonly timeoutMs?: number;
  /** Injectable for tests. */
  readonly publish?: (request: { url: string; body: DigestFlushJob; delay: number; retries: number }) => Promise<unknown>;
}

export class QStashDigestScheduler implements DigestScheduler {
  private client: Promise<InstanceType<QStashModule["Client"]>> | undefined;

  constructor(private readonly options: QStashDigestSchedulerOptions) {}

  async schedule(job: DigestFlushJob, delaySec: number): Promise<boolean> {
    try {
      const request = { url: this.options.flushUrl, body: job, delay: Math.max(1, Math.ceil(delaySec)), retries: FLUSH_RETRIES };
      const result = await runBounded(this.options.timeoutMs ?? QSTASH_MS, async () => {
        if (this.options.publish) return this.options.publish(request);
        // SDK-level retries off: one bounded attempt, and the caller falls back to an inline flush.
        this.client ??= loadSdk().then(({ Client }) => new Client({ token: this.options.token, retry: false, enableTelemetry: false }));
        return (await this.client).publishJSON(request);
      });
      if (result.kind === "done") return true;
      logger.event("wa.digest.schedule_failed", { channel: "whatsapp", reason: result.kind }, "error");
    } catch {
      logger.event("wa.digest.schedule_failed", { channel: "whatsapp", reason: "error" }, "error");
    }
    return false;
  }
}

export interface QStashSignatureVerifierOptions {
  readonly currentSigningKey: string;
  readonly nextSigningKey: string;
  /** The exact URL the job was published to; a signature for any other endpoint is rejected. */
  readonly flushUrl: string;
}

export class QStashFlushSignatureVerifier implements FlushSignatureVerifier {
  private receiver: Promise<InstanceType<QStashModule["Receiver"]>> | undefined;

  constructor(private readonly options: QStashSignatureVerifierOptions) {}

  async verify(signature: string | null, rawBody: string): Promise<boolean> {
    if (!signature || signature.length > 4096) return false;
    try {
      // devMode false: QSTASH_DEV in the environment can never switch to the local dev-server keys.
      this.receiver ??= loadSdk().then(
        ({ Receiver }) =>
          new Receiver({ currentSigningKey: this.options.currentSigningKey, nextSigningKey: this.options.nextSigningKey, devMode: false }),
      );
      // Resolves true or throws (SignatureError for a bad signature).
      return (await (await this.receiver).verify({ signature, body: rawBody, url: this.options.flushUrl, clockTolerance: 5 })) === true;
    } catch {
      return false;
    }
  }
}
