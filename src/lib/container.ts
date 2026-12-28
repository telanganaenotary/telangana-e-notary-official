import "server-only";
import { Redis } from "@upstash/redis";
import { forms } from "@/content/en/forms";
import { SITE } from "@/data/site";
import { ConsoleEmailGateway } from "@/lib/adapters/console/email-gateway";
import { ConsoleWhatsAppGateway } from "@/lib/adapters/console/whatsapp-gateway";
import { StaticServiceContentRepository } from "@/lib/adapters/fallback/static-service-content-repository";
import { MemoryKeyValueStore } from "@/lib/adapters/memory/kv";
import { MemoryRateLimiter } from "@/lib/adapters/memory/rate-limiter";
import { MetaWhatsAppGateway } from "@/lib/adapters/meta-whatsapp/whatsapp-gateway";
import { NoOpEnquiryRepository } from "@/lib/adapters/noop/noop-enquiry-repository";
import { ResendEmailGateway, createResendSender } from "@/lib/adapters/resend/email-gateway";
import { SanityServiceContentRepository } from "@/lib/adapters/sanity/service-content-repository";
import { TurnstileCaptchaVerifier } from "@/lib/adapters/turnstile/captcha-verifier";
import { UpstashKeyValueStore } from "@/lib/adapters/upstash/kv";
import { UpstashRateLimiter } from "@/lib/adapters/upstash/rate-limiter";
import { consentNoticeText } from "@/lib/domain/enquiry/notice";
import type { EnquiryDeps } from "@/lib/domain/enquiry/pipeline";
import { getServerEnv, type ServerEnv } from "@/lib/env/server";
import { siteUrl } from "@/lib/env/public";
import { canonicalJson, hmacHex, sha256Hex } from "@/lib/hash";
import { isAcceptedPhoneType } from "@/lib/phone-type";
import type { E164 } from "@/lib/phone";
import type { KeyValueStore } from "@/lib/ports/key-value-store";
import type { NotificationGateway } from "@/lib/ports/notification-gateway";
import type { RateLimiter } from "@/lib/ports/rate-limiter";
import type { ServiceContentRepository } from "@/lib/ports/service-content-repository";
import { isSanityConfigured } from "@/sanity/env";

// Composition root (structure.md A3): the only place routes and pages get adapters from.

let serviceContentRepository: ServiceContentRepository | undefined;
let enquiryDeps: EnquiryDeps | undefined;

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
  serviceContentRepository = undefined;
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
