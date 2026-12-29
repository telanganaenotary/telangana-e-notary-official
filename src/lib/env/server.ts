import "server-only";
import { z } from "zod";
import {
  WA_DEFAULT_API_VERSION,
  WA_DEFAULT_TEMPLATE_LANG,
  normalizeIndianWhatsAppPhone,
} from "@/lib/domain/whatsapp/templates";
import { logger } from "@/lib/logger";

// Server environment (tech.md A5). Parsed once, memoised, validated with Zod.
// - Production (VERCEL_ENV === 'production'): every P variable is required; a missing or invalid one
//   throws, which fails the build.
// - WhatsApp variables never fail the build. A missing or invalid one switches that part of WhatsApp
//   off (or falls back to its default) and is listed in `whatsappIssues`, which getServerEnv logs as
//   one `env.whatsapp_degraded` warning. Resend email delivery is unaffected.
// - Anywhere else: missing values switch the matching adapter to its local fallback, exposed through
//   `fallbacks`, with one warning logged.
// Error messages name variables, never values.

const PUBLIC_REQUIRED_IN_PRODUCTION = [
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_SANITY_PROJECT_ID",
  "NEXT_PUBLIC_SANITY_DATASET",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
] as const;

const SERVER_REQUIRED_IN_PRODUCTION = [
  "SANITY_WEBHOOK_SECRET",
  "TURNSTILE_SECRET_KEY",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "EMAIL_REPLY_TO",
  "ADMIN_ALERT_EMAIL",
  "LOG_HASH_SECRET",
] as const;

/** Expected in production; each one missing is reported in `whatsappIssues`, never thrown. */
const WHATSAPP_EXPECTED_IN_PRODUCTION = [
  "WHATSAPP_ACCESS_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
  "WHATSAPP_ADMIN_PHONE",
  "WHATSAPP_APP_SECRET",
  "WHATSAPP_VERIFY_TOKEN",
] as const;

const KNOWN_KEYS = [
  "VERCEL_ENV",
  ...PUBLIC_REQUIRED_IN_PRODUCTION,
  ...SERVER_REQUIRED_IN_PRODUCTION,
  ...WHATSAPP_EXPECTED_IN_PRODUCTION,
  "WHATSAPP_API_VERSION",
  "WHATSAPP_TEMPLATE_LANG",
  // Display number of the Cloud API sender, only to stop admin alerts from looping back to it.
  "WHATSAPP_SENDER_PHONE",
  // Legacy names, read only when the new name is unset.
  "WHATSAPP_ADMIN_RECIPIENT",
  "WHATSAPP_GRAPH_VERSION",
  "ADMIN_ARCHIVE_EMAIL",
  "WHATSAPP_CUSTOMER_ENABLED",
  "WHATSAPP_CUSTOMER_COUNTRIES",
  "WHATSAPP_DAILY_CAP_CUSTOMER",
  "WHATSAPP_DAILY_CAP_ADMIN",
  // Inbound webhook + debounced email digest (docs/04 A8.5). None of these ever fails the build.
  "WHATSAPP_WEBHOOK_VERIFY_TOKEN",
  "QSTASH_TOKEN",
  "QSTASH_CURRENT_SIGNING_KEY",
  "QSTASH_NEXT_SIGNING_KEY",
  "WHATSAPP_DIGEST_DELAY_SECONDS",
  "WHATSAPP_DIGEST_DAILY_CAP",
  "WHATSAPP_DIGEST_SENDER_DAILY_CAP",
  "WHATSAPP_REPLY_COOLDOWN_SECONDS",
] as const;

/** Cloudflare's always-passes test secret, the development default. */
const TURNSTILE_TEST_SECRET = "1x0000000000000000000000000000000AA";
const DEV_ADMIN_INBOX = "dev-inbox@example.com";
const DEFAULT_EMAIL_FROM = "noreply@mail.telanganaenotary.com";
const DEFAULT_EMAIL_REPLY_TO = "support@telanganaenotary.com";
/** Canonical origin when NEXT_PUBLIC_SITE_URL is unset: the QStash flush callback base. */
const DEFAULT_SITE_URL = "https://telanganaenotary.com";

const text = z.string().min(1).max(512);
/** A WhatsApp value: any present string. Its format is checked after parsing, without throwing. */
const loose = z.string().max(512).optional().catch(undefined);

const PHONE_NUMBER_ID = /^\d{5,30}$/;
const API_VERSION = /^v\d{1,3}\.\d{1,2}$/;
const TEMPLATE_LANG = /^[a-z]{2,3}(?:_[A-Z]{2})?$/;
const emailList = z
  .string()
  .max(512)
  .transform((value) =>
    value
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part.length > 0),
  )
  .pipe(z.array(z.email()).min(1).max(3));

function buildSchema() {
  return z
    .object({
      VERCEL_ENV: z.enum(["production", "preview", "development"]).optional(),
      NEXT_PUBLIC_SITE_URL: z.url().optional(),
      NEXT_PUBLIC_SANITY_PROJECT_ID: text.optional(),
      NEXT_PUBLIC_SANITY_DATASET: text.optional(),
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: text.optional(),

      SANITY_WEBHOOK_SECRET: text.optional(),
      TURNSTILE_SECRET_KEY: text.optional(),
      UPSTASH_REDIS_REST_URL: z.url().optional(),
      UPSTASH_REDIS_REST_TOKEN: text.optional(),
      RESEND_API_KEY: text.optional(),
      EMAIL_FROM: text.optional(),
      EMAIL_REPLY_TO: text.optional(),
      ADMIN_ALERT_EMAIL: emailList.optional(),
      ADMIN_ARCHIVE_EMAIL: z.email().optional(),
      LOG_HASH_SECRET: text.optional(),

      WHATSAPP_ACCESS_TOKEN: loose,
      WHATSAPP_PHONE_NUMBER_ID: loose,
      WHATSAPP_ADMIN_PHONE: loose,
      WHATSAPP_ADMIN_RECIPIENT: loose,
      WHATSAPP_SENDER_PHONE: loose,
      WHATSAPP_API_VERSION: loose,
      WHATSAPP_GRAPH_VERSION: loose,
      WHATSAPP_TEMPLATE_LANG: loose,
      WHATSAPP_APP_SECRET: loose,
      WHATSAPP_VERIFY_TOKEN: loose,
      // "true" turns visitor confirmations on. Anything else, or unset, keeps them off.
      WHATSAPP_CUSTOMER_ENABLED: loose,
      WHATSAPP_CUSTOMER_COUNTRIES: z
        .string()
        .max(256)
        .default("IN")
        .transform((value) =>
          value
            .split(",")
            .map((part) => part.trim().toUpperCase())
            .filter((part) => part.length > 0),
        )
        .pipe(z.array(z.string().regex(/^[A-Z]{2}$/)).min(1).max(50))
        .catch(["IN"]),
      WHATSAPP_DAILY_CAP_CUSTOMER: z.coerce.number().int().positive().max(100_000).default(100).catch(100),
      WHATSAPP_DAILY_CAP_ADMIN: z.coerce.number().int().positive().max(100_000).default(300).catch(300),

      WHATSAPP_WEBHOOK_VERIFY_TOKEN: loose,
      QSTASH_TOKEN: loose,
      QSTASH_CURRENT_SIGNING_KEY: loose,
      QSTASH_NEXT_SIGNING_KEY: loose,
      // Out-of-range or malformed values fall back to the default instead of failing the build.
      WHATSAPP_DIGEST_DELAY_SECONDS: z.coerce.number().int().min(10).max(3600).default(120).catch(120),
      // Resend's free plan allows 100 emails a UTC day; 30 leaves the rest for /api/enquiry.
      WHATSAPP_DIGEST_DAILY_CAP: z.coerce.number().int().min(1).max(100).default(30).catch(30),
      WHATSAPP_DIGEST_SENDER_DAILY_CAP: z.coerce.number().int().min(1).max(50).default(3).catch(3),
      WHATSAPP_REPLY_COOLDOWN_SECONDS: z.coerce.number().int().min(30).max(86_400).default(300).catch(300),
    })
    .superRefine((env, ctx) => {
      if (env.VERCEL_ENV !== "production") return;

      const fail = (key: string, message: string) => ctx.addIssue({ code: "custom", path: [key], message });

      for (const key of [...PUBLIC_REQUIRED_IN_PRODUCTION, ...SERVER_REQUIRED_IN_PRODUCTION]) {
        if (env[key] === undefined) fail(key, "required in production");
      }

    });
}

export interface ServerEnvFallbacks {
  /** Turnstile test secret in use. */
  readonly turnstile: boolean;
  /** In-memory limiter and KV (single process) instead of Upstash. */
  readonly rateLimitStore: boolean;
  /** Console email gateway (redacted) instead of Resend. */
  readonly email: boolean;
  /** Console WhatsApp gateway (redacted) instead of the Meta Cloud API. */
  readonly whatsapp: boolean;
  /** `/api/revalidate` answers 503 until a secret is set. */
  readonly sanityWebhook: boolean;
}

export interface ServerEnv {
  readonly isProduction: boolean;
  readonly SANITY_WEBHOOK_SECRET: string | undefined;
  readonly TURNSTILE_SECRET_KEY: string;
  readonly UPSTASH_REDIS_REST_URL: string | undefined;
  readonly UPSTASH_REDIS_REST_TOKEN: string | undefined;
  readonly RESEND_API_KEY: string | undefined;
  readonly EMAIL_FROM: string;
  readonly EMAIL_REPLY_TO: string;
  readonly ADMIN_ALERT_EMAIL: readonly string[];
  readonly ADMIN_ARCHIVE_EMAIL: string | undefined;
  readonly LOG_HASH_SECRET: string;
  readonly WHATSAPP_ACCESS_TOKEN: string | undefined;
  /** Digits only, or undefined when missing or malformed. */
  readonly WHATSAPP_PHONE_NUMBER_ID: string | undefined;
  /**
   * Admin alert recipient as `91XXXXXXXXXX` (WHATSAPP_ADMIN_PHONE, else the legacy
   * WHATSAPP_ADMIN_RECIPIENT). It may be the public business line (owner decision). Undefined when
   * missing, not an Indian mobile, or equal to WHATSAPP_SENDER_PHONE (alerts would loop back to the
   * Cloud API sender). Never logged.
   */
  readonly WHATSAPP_ADMIN_PHONE: string | undefined;
  /** WHATSAPP_API_VERSION (else the legacy WHATSAPP_GRAPH_VERSION), default `v25.0`. */
  readonly WHATSAPP_API_VERSION: string;
  /** Default `en`, the language both templates are approved in. */
  readonly WHATSAPP_TEMPLATE_LANG: string;
  readonly WHATSAPP_APP_SECRET: string | undefined;
  /** WHATSAPP_WEBHOOK_VERIFY_TOKEN, else the earlier name WHATSAPP_VERIFY_TOKEN. */
  readonly WHATSAPP_VERIFY_TOKEN: string | undefined;
  /**
   * The Cloud API sender's own number as `91XXXXXXXXXX`, or undefined. Used only as a self-loop guard
   * (admin alerts and inbound messages from it are ignored). Never logged.
   */
  readonly WHATSAPP_SENDER_PHONE: string | undefined;
  readonly WHATSAPP_CUSTOMER_ENABLED: boolean;
  readonly WHATSAPP_CUSTOMER_COUNTRIES: readonly string[];
  readonly WHATSAPP_DAILY_CAP_CUSTOMER: number;
  readonly WHATSAPP_DAILY_CAP_ADMIN: number;
  /** Canonical origin without a trailing slash: NEXT_PUBLIC_SITE_URL, else https://telanganaenotary.com. */
  readonly SITE_URL: string;
  readonly QSTASH_TOKEN: string | undefined;
  readonly QSTASH_CURRENT_SIGNING_KEY: string | undefined;
  readonly QSTASH_NEXT_SIGNING_KEY: string | undefined;
  /** Debounce window before one digest email per sender. Default 120 s. */
  readonly WHATSAPP_DIGEST_DELAY_SECONDS: number;
  /** Digest emails per UTC day, all senders. Default 30. */
  readonly WHATSAPP_DIGEST_DAILY_CAP: number;
  /** Digest emails per sender per UTC day. Default 3. */
  readonly WHATSAPP_DIGEST_SENDER_DAILY_CAP: number;
  /** One free-text auto-reply per sender per window. Default 300 s. Menu taps bypass it. */
  readonly WHATSAPP_REPLY_COOLDOWN_SECONDS: number;
  /**
   * WhatsApp variables that are missing (production only) or malformed, as `NAME:missing` or
   * `NAME:invalid`. Names only, never values. Empty when WhatsApp is fully configured.
   */
  readonly whatsappIssues: readonly string[];
  readonly fallbacks: ServerEnvFallbacks;
}

export type RawEnv = Readonly<Record<string, string | undefined>>;

function pickKnown(raw: RawEnv): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of KNOWN_KEYS) {
    const value = raw[key]?.trim();
    if (value) out[key] = value; // an empty value (`KEY=`) counts as unset
  }
  return out;
}

/** Pure parser. Throws an Error naming the variables at fault (never their values). */
export function parseServerEnv(raw: RawEnv): ServerEnv {
  const result = buildSchema().safeParse(pickKnown(raw));
  if (!result.success) {
    const details = result.error.issues.map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`);
    throw new Error(`Invalid server environment. ${details.join("; ")}`);
  }
  const env = result.data;
  const isProduction = env.VERCEL_ENV === "production";
  const whatsapp = resolveWhatsApp(env, isProduction);

  const fallbacks: ServerEnvFallbacks = {
    turnstile: env.TURNSTILE_SECRET_KEY === undefined,
    rateLimitStore: !(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN),
    email: env.RESEND_API_KEY === undefined,
    // Sending needs the token and the sender id. The admin recipient is optional: without it only
    // the admin alert is skipped, and visitor confirmations can still go out when enabled.
    whatsapp: !(whatsapp.accessToken && whatsapp.phoneNumberId),
    sanityWebhook: env.SANITY_WEBHOOK_SECRET === undefined,
  };

  return {
    isProduction,
    SANITY_WEBHOOK_SECRET: env.SANITY_WEBHOOK_SECRET,
    TURNSTILE_SECRET_KEY: env.TURNSTILE_SECRET_KEY ?? TURNSTILE_TEST_SECRET,
    UPSTASH_REDIS_REST_URL: env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: env.UPSTASH_REDIS_REST_TOKEN,
    RESEND_API_KEY: env.RESEND_API_KEY,
    EMAIL_FROM: env.EMAIL_FROM ?? DEFAULT_EMAIL_FROM,
    EMAIL_REPLY_TO: env.EMAIL_REPLY_TO ?? DEFAULT_EMAIL_REPLY_TO,
    ADMIN_ALERT_EMAIL: env.ADMIN_ALERT_EMAIL ?? [DEV_ADMIN_INBOX],
    ADMIN_ARCHIVE_EMAIL: env.ADMIN_ARCHIVE_EMAIL,
    // Random per boot is acceptable only outside production (production requires the variable).
    LOG_HASH_SECRET: env.LOG_HASH_SECRET ?? globalThis.crypto.randomUUID(),
    WHATSAPP_ACCESS_TOKEN: whatsapp.accessToken,
    WHATSAPP_PHONE_NUMBER_ID: whatsapp.phoneNumberId,
    WHATSAPP_ADMIN_PHONE: whatsapp.adminPhone,
    WHATSAPP_API_VERSION: whatsapp.apiVersion,
    WHATSAPP_TEMPLATE_LANG: whatsapp.templateLang,
    WHATSAPP_APP_SECRET: env.WHATSAPP_APP_SECRET,
    WHATSAPP_VERIFY_TOKEN: env.WHATSAPP_WEBHOOK_VERIFY_TOKEN ?? env.WHATSAPP_VERIFY_TOKEN,
    WHATSAPP_SENDER_PHONE: whatsapp.senderPhone,
    WHATSAPP_CUSTOMER_ENABLED: env.WHATSAPP_CUSTOMER_ENABLED === "true",
    WHATSAPP_CUSTOMER_COUNTRIES: env.WHATSAPP_CUSTOMER_COUNTRIES,
    WHATSAPP_DAILY_CAP_CUSTOMER: env.WHATSAPP_DAILY_CAP_CUSTOMER,
    WHATSAPP_DAILY_CAP_ADMIN: env.WHATSAPP_DAILY_CAP_ADMIN,
    SITE_URL: (env.NEXT_PUBLIC_SITE_URL ?? DEFAULT_SITE_URL).replace(/\/+$/, ""),
    QSTASH_TOKEN: env.QSTASH_TOKEN,
    QSTASH_CURRENT_SIGNING_KEY: env.QSTASH_CURRENT_SIGNING_KEY,
    QSTASH_NEXT_SIGNING_KEY: env.QSTASH_NEXT_SIGNING_KEY,
    WHATSAPP_DIGEST_DELAY_SECONDS: env.WHATSAPP_DIGEST_DELAY_SECONDS,
    WHATSAPP_DIGEST_DAILY_CAP: env.WHATSAPP_DIGEST_DAILY_CAP,
    WHATSAPP_DIGEST_SENDER_DAILY_CAP: env.WHATSAPP_DIGEST_SENDER_DAILY_CAP,
    WHATSAPP_REPLY_COOLDOWN_SECONDS: env.WHATSAPP_REPLY_COOLDOWN_SECONDS,
    whatsappIssues: whatsapp.issues,
    fallbacks,
  };
}

interface ResolvedWhatsApp {
  readonly accessToken: string | undefined;
  readonly phoneNumberId: string | undefined;
  readonly adminPhone: string | undefined;
  readonly senderPhone: string | undefined;
  readonly apiVersion: string;
  readonly templateLang: string;
  readonly issues: readonly string[];
}

type WhatsAppRaw = {
  readonly [K in
    | (typeof WHATSAPP_EXPECTED_IN_PRODUCTION)[number]
    | "WHATSAPP_ADMIN_RECIPIENT"
    | "WHATSAPP_WEBHOOK_VERIFY_TOKEN"
    | "WHATSAPP_SENDER_PHONE"
    | "WHATSAPP_API_VERSION"
    | "WHATSAPP_GRAPH_VERSION"
    | "WHATSAPP_TEMPLATE_LANG"]?: string | undefined;
};

/** Checks each WhatsApp value; a bad one is dropped (or defaulted) and named in `issues`. Never throws. */
function resolveWhatsApp(env: WhatsAppRaw, isProduction: boolean): ResolvedWhatsApp {
  const issues: string[] = [];
  const check = (name: string, value: string | undefined, valid: (v: string) => boolean): string | undefined => {
    if (value === undefined) return undefined;
    if (valid(value)) return value;
    issues.push(`${name}:invalid`);
    return undefined;
  };

  const accessToken = env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = check("WHATSAPP_PHONE_NUMBER_ID", env.WHATSAPP_PHONE_NUMBER_ID, (v) => PHONE_NUMBER_ID.test(v));

  const adminName = env.WHATSAPP_ADMIN_PHONE !== undefined ? "WHATSAPP_ADMIN_PHONE" : "WHATSAPP_ADMIN_RECIPIENT";
  const adminRaw = env.WHATSAPP_ADMIN_PHONE ?? env.WHATSAPP_ADMIN_RECIPIENT;
  let adminPhone = adminRaw === undefined ? undefined : (normalizeIndianWhatsAppPhone(adminRaw) ?? undefined);
  if (adminRaw !== undefined && adminPhone === undefined) issues.push(`${adminName}:invalid`);

  // Self-loop guard: the Cloud API sender cannot message itself, so an admin recipient equal to the
  // sender would fail every alert. The admin alert is switched off (email still carries the 200).
  // The admin recipient MAY equal BUSINESS_PHONE_E164 (owner decision); that is not checked.
  const senderRaw = env.WHATSAPP_SENDER_PHONE;
  const senderPhone = senderRaw === undefined ? undefined : (normalizeIndianWhatsAppPhone(senderRaw) ?? undefined);
  if (senderRaw !== undefined && senderPhone === undefined) issues.push("WHATSAPP_SENDER_PHONE:invalid");
  if (adminPhone !== undefined && adminPhone === senderPhone) {
    issues.push(`${adminName}:equals_sender`);
    adminPhone = undefined;
  }

  const versionName = env.WHATSAPP_API_VERSION !== undefined ? "WHATSAPP_API_VERSION" : "WHATSAPP_GRAPH_VERSION";
  const apiVersion =
    check(versionName, env.WHATSAPP_API_VERSION ?? env.WHATSAPP_GRAPH_VERSION, (v) => API_VERSION.test(v)) ?? WA_DEFAULT_API_VERSION;
  const templateLang =
    check("WHATSAPP_TEMPLATE_LANG", env.WHATSAPP_TEMPLATE_LANG, (v) => TEMPLATE_LANG.test(v)) ?? WA_DEFAULT_TEMPLATE_LANG;
  // Both templates are approved in `en`; another code (such as `en_US`) fails every send with 132001.
  if (templateLang !== WA_DEFAULT_TEMPLATE_LANG) issues.push("WHATSAPP_TEMPLATE_LANG:not_en");

  if (isProduction) {
    const present: Record<(typeof WHATSAPP_EXPECTED_IN_PRODUCTION)[number], unknown> = {
      WHATSAPP_ACCESS_TOKEN: accessToken,
      WHATSAPP_PHONE_NUMBER_ID: env.WHATSAPP_PHONE_NUMBER_ID,
      WHATSAPP_ADMIN_PHONE: adminRaw,
      WHATSAPP_APP_SECRET: env.WHATSAPP_APP_SECRET,
      WHATSAPP_VERIFY_TOKEN: env.WHATSAPP_WEBHOOK_VERIFY_TOKEN ?? env.WHATSAPP_VERIFY_TOKEN,
    };
    for (const key of WHATSAPP_EXPECTED_IN_PRODUCTION) {
      if (present[key] === undefined) issues.push(`${key}:missing`);
    }
  }
  return { accessToken, phoneNumberId, adminPhone, senderPhone, apiVersion, templateLang, issues };
}

let memo: ServerEnv | undefined;

/** Parsed once per process. Throws in production when a P variable is missing or invalid. */
export function getServerEnv(): ServerEnv {
  if (memo) return memo;
  const parsed = parseServerEnv(process.env);
  const active = Object.entries(parsed.fallbacks)
    .filter(([, on]) => on)
    .map(([name]) => name);
  if (!parsed.isProduction && active.length > 0) {
    logger.event("env.fallback", { kind: "server-env", reason: active.join(",") });
  }
  if (parsed.whatsappIssues.length > 0) {
    // Names only. WhatsApp is switched off (or defaulted) where needed; email delivery is unaffected.
    const selfLoop = parsed.whatsappIssues.some((issue) => issue.endsWith(":equals_sender"));
    logger.event("env.whatsapp_degraded", { channel: "whatsapp", reason: parsed.whatsappIssues.join(",") }, selfLoop ? "error" : "warn");
  }
  memo = parsed;
  return parsed;
}

/** Test helper: forget the memoised value so the next call re-reads `process.env`. */
export function resetServerEnvForTests(): void {
  memo = undefined;
}
