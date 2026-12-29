import "server-only";
import { Redis } from "@upstash/redis";
import { common } from "@/content/en/common";
import { forms } from "@/content/en/forms";
import { SITE } from "@/data/site";
import { ConsoleEmailGateway } from "@/lib/adapters/console/email-gateway";
import { ConsoleWhatsAppGateway } from "@/lib/adapters/console/whatsapp-gateway";
import { ConsoleWhatsAppSessionSender, unconfiguredSessionSender } from "@/lib/adapters/console/whatsapp-session-sender";
import { StaticServiceContentRepository } from "@/lib/adapters/fallback/static-service-content-repository";
import { MemoryKeyValueStore } from "@/lib/adapters/memory/kv";
import { MemoryRateLimiter } from "@/lib/adapters/memory/rate-limiter";
import { MemoryRedis } from "@/lib/adapters/memory/redis-lite";
import { MetaWhatsAppSessionSender } from "@/lib/adapters/meta-whatsapp/session-sender";
import { MetaWhatsAppGateway } from "@/lib/adapters/meta-whatsapp/whatsapp-gateway";
import { NoOpEnquiryRepository } from "@/lib/adapters/noop/noop-enquiry-repository";
import { ResendEmailGateway, createResendSender } from "@/lib/adapters/resend/email-gateway";
import { SanityServiceContentRepository } from "@/lib/adapters/sanity/service-content-repository";
import { TurnstileCaptchaVerifier } from "@/lib/adapters/turnstile/captcha-verifier";
import { UpstashKeyValueStore } from "@/lib/adapters/upstash/kv";
import { QStashDigestScheduler, QStashFlushSignatureVerifier } from "@/lib/adapters/upstash/qstash";
import { UpstashRateLimiter } from "@/lib/adapters/upstash/rate-limiter";
import { UpstashWhatsAppDigestStore } from "@/lib/adapters/upstash/whatsapp-digest-store";
import { formatBusinessPhone, publicSupportPhone, readBusinessPhone } from "@/lib/business-phone";
import { consentNoticeText } from "@/lib/domain/enquiry/notice";
import type { EnquiryDeps } from "@/lib/domain/enquiry/pipeline";
import type { InboundDeps } from "@/lib/domain/whatsapp/inbound-pipeline";
import { getServerEnv, type ServerEnv } from "@/lib/env/server";
import { siteUrl } from "@/lib/env/public";
import { canonicalJson, hmacHex, sha256Hex } from "@/lib/hash";
import { logger } from "@/lib/logger";
import { isAcceptedPhoneType } from "@/lib/phone-type";
import type { E164 } from "@/lib/phone";
import type { KeyValueStore } from "@/lib/ports/key-value-store";
import type { NotificationGateway } from "@/lib/ports/notification-gateway";
import type { RateLimiter } from "@/lib/ports/rate-limiter";
import type { ServiceContentRepository } from "@/lib/ports/service-content-repository";
import type { FlushSignatureVerifier, WhatsAppSessionSender } from "@/lib/ports/whatsapp-inbound";
import { isSanityConfigured } from "@/sanity/env";

// Composition root (structure.md A3): the only place routes and pages get adapters from.

let serviceContentRepository: ServiceContentRepository | undefined;
let enquiryDeps: EnquiryDeps | undefined;
let whatsAppInboundDeps: WhatsAppInboundDeps | undefined;

/** Sanity-backed when NEXT_PUBLIC_SANITY_PROJECT_ID is set, otherwise the built-in content. */
export function getServiceContentRepository(): ServiceContentRepository {
  serviceContentRepository ??= isSanityConfigured
    ? new SanityServiceContentRepository()
    : new StaticServiceContentRepository();
  return serviceContentRepository;
}

/**
 * Everything `handleEnquiry` needs (T7.1). Vendor adapters when their env is set. Outside production,
 * a missing variable switches that adapter to its local fallback (tech.md A5). In production the env
 * parser already requires Resend, Upstash and Turnstile; WhatsApp may be absent or partly configured,
 * and then the missing part is switched off instead of falling back to the console gateway, because
 * the console gateway reports `accepted` and a production enquiry must never count that as delivered.
 */
export function getEnquiryDeps(): EnquiryDeps {
  enquiryDeps ??= buildEnquiryDeps(getServerEnv());
  return enquiryDeps;
}

/** Test helper: forget memoised dependencies so the next call rebuilds them from the current env. */
export function resetContainerForTests(): void {
  enquiryDeps = undefined;
  whatsAppInboundDeps = undefined;
  serviceContentRepository = undefined;
}

/** Path of the QStash callback, on the canonical origin. */
export const WHATSAPP_FLUSH_PATH = "/api/whatsapp/flush";

/** The inbound pipeline's ports plus the flush route's signature verifier (null: not configured). */
export interface WhatsAppInboundDeps extends InboundDeps {
  readonly verifier: FlushSignatureVerifier | null;
  /** The Cloud API sender's own number (`91XXXXXXXXXX`), for the inbound self-loop guard. */
  readonly senderPhone: string | undefined;
}

/**
 * Dependencies of /api/whatsapp/webhook and /api/whatsapp/flush, built on first use (never at import
 * time, so `next build` and CI without these variables are unaffected).
 */
export function getWhatsAppInboundDeps(): WhatsAppInboundDeps {
  whatsAppInboundDeps ??= buildWhatsAppInboundDeps(getServerEnv(), getEnquiryDeps());
  return whatsAppInboundDeps;
}

/** Pure wiring from an env snapshot. Reuses the enquiry pipeline's email gateway, KV and HMAC. Exported for tests. */
export function buildWhatsAppInboundDeps(env: ServerEnv, enquiry: Pick<EnquiryDeps, "email" | "kv" | "hmac" | "config">): WhatsAppInboundDeps {
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = env;
  const redis = url && token ? new Redis({ url, token, retry: false, automaticDeserialization: false }) : new MemoryRedis();

  // QStash must reach the callback over the public internet: https, and not a local host.
  const origin = new URL(env.SITE_URL);
  const reachable = origin.protocol === "https:" && !["localhost", "127.0.0.1", "0.0.0.0"].includes(origin.hostname);
  const flushUrl = `${origin.origin}${WHATSAPP_FLUSH_PATH}`;
  const scheduler = reachable && env.QSTASH_TOKEN ? new QStashDigestScheduler({ token: env.QSTASH_TOKEN, flushUrl }) : null;
  const verifier =
    env.QSTASH_CURRENT_SIGNING_KEY && env.QSTASH_NEXT_SIGNING_KEY
      ? new QStashFlushSignatureVerifier({ currentSigningKey: env.QSTASH_CURRENT_SIGNING_KEY, nextSigningKey: env.QSTASH_NEXT_SIGNING_KEY, flushUrl })
      : null;
  if (env.isProduction && (!scheduler || !verifier)) {
    // Names only. Without QStash each new debounce window is emailed right away instead.
    logger.event("env.whatsapp_degraded", { channel: "whatsapp", reason: "QSTASH:not_configured" });
  }

  const supportPhone = publicSupportPhone(env.WHATSAPP_ADMIN_PHONE, readBusinessPhone());

  return {
    store: new UpstashWhatsAppDigestStore({ redis }),
    scheduler,
    verifier,
    sender: buildSessionSender(env),
    email: enquiry.email,
    kv: enquiry.kv,
    hmac: enquiry.hmac,
    now: () => new Date(),
    senderPhone: env.WHATSAPP_SENDER_PHONE,
    config: {
      adminEmails: enquiry.config.adminEmails,
      digestDelaySec: env.WHATSAPP_DIGEST_DELAY_SECONDS,
      digestDailyCap: env.WHATSAPP_DIGEST_DAILY_CAP,
      digestSenderDailyCap: env.WHATSAPP_DIGEST_SENDER_DAILY_CAP,
      replyCooldownSec: env.WHATSAPP_REPLY_COOLDOWN_SECONDS,
      responder: {
        siteOrigin: SITE.origin,
        supportPhoneDisplay: supportPhone ? formatBusinessPhone(supportPhone) : undefined,
        supportEmail: SITE.email.support,
        office: `${SITE.address.locality}, ${SITE.address.district} District, ${SITE.address.region}`,
        hours: common.footer.hoursValue,
      },
    },
  };
}

function buildSessionSender(env: ServerEnv): WhatsAppSessionSender {
  if (!env.fallbacks.whatsapp && env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID) {
    return new MetaWhatsAppSessionSender({
      accessToken: env.WHATSAPP_ACCESS_TOKEN,
      phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID,
      apiVersion: env.WHATSAPP_API_VERSION,
      hashMessageId: (id) => Buffer.from(hmacHex(id), "hex").toString("base64url"),
    });
  }
  return env.isProduction ? unconfiguredSessionSender : new ConsoleWhatsAppSessionSender();
}

/** Pure wiring from an env snapshot. Exported for tests. */
export function buildEnquiryDeps(env: ServerEnv): EnquiryDeps {
  const { fallbacks, isProduction } = env;

  const { rateLimiter, kv } = buildStores(env);

  const whatsappOff = isProduction && fallbacks.whatsapp;
  const adminRecipient = env.WHATSAPP_ADMIN_PHONE; // already `91XXXXXXXXXX`, or undefined

  const siteOrigin = new URL(siteUrl).origin;
  const allowedHostnames = [...new Set([new URL(SITE.origin).hostname, new URL(siteUrl).hostname, "localhost"])];

  return {
    repo: new NoOpEnquiryRepository(),
    email: buildEmail(env),
    whatsapp: buildWhatsApp(env),
    kv,
    rateLimiter,
    captcha: new TurnstileCaptchaVerifier({ secret: env.TURNSTILE_SECRET_KEY, allowedHostnames }),
    // Phone numbers reach the key space only as `hmac(digits)`, so `wa:optout:{hmac}` matches the
    // Meta webhook's `from` (digits, no "+"). The pipeline and dispatch apply `toMetaTo` themselves.
    hmac: hmacHex,
    sha256: sha256Hex,
    canonicalJson,
    isAcceptedPhoneType,
    now: () => new Date(),
    allowedOrigins: isProduction ? [siteOrigin] : [...new Set([siteOrigin, "http://localhost:3000"])],
    noticeTextSha256: sha256Hex(consentNoticeText(forms.consent)),
    config: {
      adminEmails: env.ADMIN_ALERT_EMAIL,
      archiveEmail: env.ADMIN_ARCHIVE_EMAIL,
      adminWhatsAppRecipient: adminRecipient && !whatsappOff ? (`+${adminRecipient}` as E164) : undefined,
      adminDailyCap: env.WHATSAPP_DAILY_CAP_ADMIN,
      customerWhatsApp: {
        enabled: env.WHATSAPP_CUSTOMER_ENABLED && !whatsappOff,
        countries: env.WHATSAPP_CUSTOMER_COUNTRIES,
        dailyCap: env.WHATSAPP_DAILY_CAP_CUSTOMER,
      },
    },
  };
}


function buildStores(env: ServerEnv): { rateLimiter: RateLimiter; kv: KeyValueStore } {
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = env;
  if (env.fallbacks.rateLimitStore || !url || !token) {
    return { rateLimiter: new MemoryRateLimiter(), kv: new MemoryKeyValueStore() };
  }
  // No client-side retries: every call already has a 1.5 s deadline and fails open.
  // The KV client must not deserialise: `get` of "12" has to stay the string "12".
  return {
    rateLimiter: new UpstashRateLimiter({ redis: new Redis({ url, token, retry: false }) }),
    kv: new UpstashKeyValueStore({ redis: new Redis({ url, token, retry: false, automaticDeserialization: false }) }),
  };
}

function buildEmail(env: ServerEnv): NotificationGateway<"email"> {
  if (env.fallbacks.email || !env.RESEND_API_KEY) return new ConsoleEmailGateway();
  return new ResendEmailGateway({
    sender: createResendSender(env.RESEND_API_KEY),
    from: env.EMAIL_FROM,
    replyTo: env.EMAIL_REPLY_TO,
  });
}

function buildWhatsApp(env: ServerEnv): NotificationGateway<"whatsapp"> {
  const configured = !env.fallbacks.whatsapp && env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID;
  if (configured) {
    return new MetaWhatsAppGateway({
      accessToken: env.WHATSAPP_ACCESS_TOKEN as string,
      phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID as string,
      apiVersion: env.WHATSAPP_API_VERSION,
      templateLang: env.WHATSAPP_TEMPLATE_LANG,
      // Logs carry an HMAC (LOG_HASH_SECRET) of the wamid, never the wamid itself: it embeds the
      // recipient number. base64url, so the logger's digit-run redaction never mangles it.
      hashMessageId: (id) => Buffer.from(hmacHex(id), "hex").toString("base64url"),
    });
  }
  if (!env.isProduction) return new ConsoleWhatsAppGateway();
  return unconfiguredWhatsApp;
}

/** Production without WhatsApp credentials: never called (admin and customer WhatsApp are switched off). */
const unconfiguredWhatsApp: NotificationGateway<"whatsapp"> = {
  channel: "whatsapp",
  async send() {
    return { state: "skipped", reason: "not_configured", at: new Date().toISOString() };
  },
};
