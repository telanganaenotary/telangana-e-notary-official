import "server-only";
import { z } from "zod";
import * as siteData from "@/data/site";
import { logger } from "@/lib/logger";

// Server environment (tech.md A5). Parsed once, memoised, validated with Zod.
// - Production (VERCEL_ENV === 'production'): every P variable is required; a missing or invalid one
//   throws, which fails the build. WhatsApp variables may be omitted when ADMIN_ALERT_EMAIL lists
//   2 or more addresses (docs/08 fallback: two independent inboxes are the real-time channels).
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

const WHATSAPP_REQUIRED_IN_PRODUCTION = [
  "WHATSAPP_ACCESS_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
  "WHATSAPP_ADMIN_RECIPIENT",
  "WHATSAPP_TEMPLATE_ADMIN",
  "WHATSAPP_TEMPLATE_CUSTOMER",
  "WHATSAPP_TEMPLATE_LANG",
  "WHATSAPP_GRAPH_VERSION",
  "WHATSAPP_APP_SECRET",
  "WHATSAPP_VERIFY_TOKEN",
] as const;

const KNOWN_KEYS = [
  "VERCEL_ENV",
  ...PUBLIC_REQUIRED_IN_PRODUCTION,
  ...SERVER_REQUIRED_IN_PRODUCTION,
  ...WHATSAPP_REQUIRED_IN_PRODUCTION,
  "ADMIN_ARCHIVE_EMAIL",
  "WHATSAPP_CUSTOMER_ENABLED",
  "WHATSAPP_CUSTOMER_COUNTRIES",
  "WHATSAPP_DAILY_CAP_CUSTOMER",
  "WHATSAPP_DAILY_CAP_ADMIN",
] as const;

/** Cloudflare's always-passes test secret, the development default. */
const TURNSTILE_TEST_SECRET = "1x0000000000000000000000000000000AA";
const DEV_ADMIN_INBOX = "dev-inbox@example.com";
const DEFAULT_EMAIL_FROM = "noreply@mail.telanganaenotary.com";
const DEFAULT_EMAIL_REPLY_TO = "support@telanganaenotary.com";

const text = z.string().min(1).max(512);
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

/** Last 10 digits: the national number, whatever the country-code formatting. */
function nationalDigits(value: string): string {
  return value.replace(/\D/g, "").slice(-10);
}

/** Declared in src/data/site.ts once the owner provides it. Absent until then (tech.md A6). */
function declaredBusinessPhone(): string | null {
  const value = (siteData as Readonly<Record<string, unknown>>).BUSINESS_PHONE_E164;
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function buildSchema(businessPhone: string | null) {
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

      WHATSAPP_ACCESS_TOKEN: text.optional(),
      WHATSAPP_PHONE_NUMBER_ID: z.string().regex(/^\d{5,30}$/).optional(),
      WHATSAPP_ADMIN_RECIPIENT: z.string().regex(/^\+?[1-9]\d{7,14}$/).optional(),
      WHATSAPP_TEMPLATE_ADMIN: z.string().regex(/^[a-z0-9_]{1,512}$/).optional(),
      WHATSAPP_TEMPLATE_CUSTOMER: z.string().regex(/^[a-z0-9_]{1,512}$/).optional(),
      WHATSAPP_TEMPLATE_LANG: z.string().regex(/^[a-z]{2,3}(?:_[A-Z]{2})?$/).optional(),
      WHATSAPP_GRAPH_VERSION: z.string().regex(/^v\d+\.\d+$/).optional(),
      WHATSAPP_APP_SECRET: text.optional(),
      WHATSAPP_VERIFY_TOKEN: text.optional(),
      WHATSAPP_CUSTOMER_ENABLED: z.enum(["true", "false"]).default("false"),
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
        .pipe(z.array(z.string().regex(/^[A-Z]{2}$/)).min(1).max(50)),
      WHATSAPP_DAILY_CAP_CUSTOMER: z.coerce.number().int().positive().max(100_000).default(100),
      WHATSAPP_DAILY_CAP_ADMIN: z.coerce.number().int().positive().max(100_000).default(300),
    })
    .superRefine((env, ctx) => {
      if (env.VERCEL_ENV !== "production") return;

      const fail = (key: string, message: string) => ctx.addIssue({ code: "custom", path: [key], message });

      for (const key of [...PUBLIC_REQUIRED_IN_PRODUCTION, ...SERVER_REQUIRED_IN_PRODUCTION]) {
        if (env[key] === undefined) fail(key, "required in production");
      }

      const alertAddresses = env.ADMIN_ALERT_EMAIL?.length ?? 0;
      if (alertAddresses < 2) {
        for (const key of WHATSAPP_REQUIRED_IN_PRODUCTION) {
          if (env[key] === undefined) fail(key, "required in production unless ADMIN_ALERT_EMAIL lists 2 or more addresses");
        }
      }

      // The owner's personal WhatsApp number must never double as the public business number.
      // Skipped while BUSINESS_PHONE_E164 is not declared in src/data/site.ts.
      if (
        businessPhone !== null &&
        env.WHATSAPP_ADMIN_RECIPIENT !== undefined &&
        nationalDigits(businessPhone) === nationalDigits(env.WHATSAPP_ADMIN_RECIPIENT)
      ) {
        fail("WHATSAPP_ADMIN_RECIPIENT", "must differ from BUSINESS_PHONE_E164 (src/data/site.ts)");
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
  readonly WHATSAPP_PHONE_NUMBER_ID: string | undefined;
  /** Owner's personal number. Never log, render or send to the browser. */
  readonly WHATSAPP_ADMIN_RECIPIENT: string | undefined;
  readonly WHATSAPP_TEMPLATE_ADMIN: string | undefined;
  readonly WHATSAPP_TEMPLATE_CUSTOMER: string | undefined;
  readonly WHATSAPP_TEMPLATE_LANG: string | undefined;
  readonly WHATSAPP_GRAPH_VERSION: string | undefined;
  readonly WHATSAPP_APP_SECRET: string | undefined;
  readonly WHATSAPP_VERIFY_TOKEN: string | undefined;
  readonly WHATSAPP_CUSTOMER_ENABLED: boolean;
  readonly WHATSAPP_CUSTOMER_COUNTRIES: readonly string[];
  readonly WHATSAPP_DAILY_CAP_CUSTOMER: number;
  readonly WHATSAPP_DAILY_CAP_ADMIN: number;
  readonly fallbacks: ServerEnvFallbacks;
}

export type RawEnv = Readonly<Record<string, string | undefined>>;

export interface ParseOptions {
  /** `BUSINESS_PHONE_E164` from src/data/site.ts, or null while the owner has not provided it. */
  readonly businessPhone: string | null;
}

function pickKnown(raw: RawEnv): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of KNOWN_KEYS) {
    const value = raw[key]?.trim();
    if (value) out[key] = value; // an empty value (`KEY=`) counts as unset
  }
  return out;
}

/** Pure parser. Throws an Error naming the variables at fault (never their values). */
export function parseServerEnv(raw: RawEnv, options: ParseOptions): ServerEnv {
  const result = buildSchema(options.businessPhone).safeParse(pickKnown(raw));
  if (!result.success) {
    const details = result.error.issues.map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`);
    throw new Error(`Invalid server environment. ${details.join("; ")}`);
  }
  const env = result.data;
  const isProduction = env.VERCEL_ENV === "production";

  const whatsappConfigured = Boolean(
    env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID && env.WHATSAPP_ADMIN_RECIPIENT,
  );
  const fallbacks: ServerEnvFallbacks = {
    turnstile: env.TURNSTILE_SECRET_KEY === undefined,
    rateLimitStore: !(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN),
    email: env.RESEND_API_KEY === undefined,
    whatsapp: !whatsappConfigured,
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
    WHATSAPP_ACCESS_TOKEN: env.WHATSAPP_ACCESS_TOKEN,
    WHATSAPP_PHONE_NUMBER_ID: env.WHATSAPP_PHONE_NUMBER_ID,
    WHATSAPP_ADMIN_RECIPIENT: env.WHATSAPP_ADMIN_RECIPIENT,
    WHATSAPP_TEMPLATE_ADMIN: env.WHATSAPP_TEMPLATE_ADMIN,
    WHATSAPP_TEMPLATE_CUSTOMER: env.WHATSAPP_TEMPLATE_CUSTOMER,
    WHATSAPP_TEMPLATE_LANG: env.WHATSAPP_TEMPLATE_LANG,
    WHATSAPP_GRAPH_VERSION: env.WHATSAPP_GRAPH_VERSION,
    WHATSAPP_APP_SECRET: env.WHATSAPP_APP_SECRET,
    WHATSAPP_VERIFY_TOKEN: env.WHATSAPP_VERIFY_TOKEN,
    WHATSAPP_CUSTOMER_ENABLED: env.WHATSAPP_CUSTOMER_ENABLED === "true",
    WHATSAPP_CUSTOMER_COUNTRIES: env.WHATSAPP_CUSTOMER_COUNTRIES,
    WHATSAPP_DAILY_CAP_CUSTOMER: env.WHATSAPP_DAILY_CAP_CUSTOMER,
    WHATSAPP_DAILY_CAP_ADMIN: env.WHATSAPP_DAILY_CAP_ADMIN,
    fallbacks,
  };
}

let memo: ServerEnv | undefined;

/** Parsed once per process. Throws in production when a P variable is missing or invalid. */
export function getServerEnv(): ServerEnv {
  if (memo) return memo;
  const parsed = parseServerEnv(process.env, { businessPhone: declaredBusinessPhone() });
  const active = Object.entries(parsed.fallbacks)
    .filter(([, on]) => on)
    .map(([name]) => name);
  if (!parsed.isProduction && active.length > 0) {
    logger.event("env.fallback", { kind: "server-env", reason: active.join(",") });
  }
  memo = parsed;
  return parsed;
}

/** Test helper: forget the memoised value so the next call re-reads `process.env`. */
export function resetServerEnvForTests(): void {
  memo = undefined;
}
