import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConsoleEmailGateway } from '@/lib/adapters/console/email-gateway';
import { ConsoleWhatsAppGateway } from '@/lib/adapters/console/whatsapp-gateway';
import { MemoryKeyValueStore } from '@/lib/adapters/memory/kv';
import { MemoryRateLimiter } from '@/lib/adapters/memory/rate-limiter';
import { MetaWhatsAppGateway } from '@/lib/adapters/meta-whatsapp/whatsapp-gateway';
import { NoOpEnquiryRepository } from '@/lib/adapters/noop/noop-enquiry-repository';
import { ResendEmailGateway } from '@/lib/adapters/resend/email-gateway';
import { TurnstileCaptchaVerifier } from '@/lib/adapters/turnstile/captcha-verifier';
import { UpstashKeyValueStore } from '@/lib/adapters/upstash/kv';
import { UpstashRateLimiter } from '@/lib/adapters/upstash/rate-limiter';
import { buildEnquiryDeps, getEnquiryDeps, resetContainerForTests } from '@/lib/container';
import { consentNoticeText } from '@/lib/domain/enquiry/notice';
import { forms } from '@/content/en/forms';
import { getServerEnv, parseServerEnv, resetServerEnvForTests, type RawEnv } from '@/lib/env/server';
import { canonicalJson, hmacHex, sha256Hex } from '@/lib/hash';
import { isAcceptedPhoneType } from '@/lib/phone-type';

const env = (raw: RawEnv = {}) => parseServerEnv(raw);

const UPSTASH: RawEnv = { UPSTASH_REDIS_REST_URL: 'https://example.upstash.io', UPSTASH_REDIS_REST_TOKEN: 'token' };
const RESEND: RawEnv = { RESEND_API_KEY: 'key', EMAIL_FROM: 'noreply@mail.example.com', EMAIL_REPLY_TO: 'support@example.com' };
const WHATSAPP: RawEnv = {
  WHATSAPP_ACCESS_TOKEN: 'wa-token',
  WHATSAPP_PHONE_NUMBER_ID: '123456789012',
  WHATSAPP_ADMIN_PHONE: '919000000001',
  WHATSAPP_TEMPLATE_LANG: 'en',
  WHATSAPP_API_VERSION: 'v25.0',
  WHATSAPP_APP_SECRET: 'app',
  WHATSAPP_VERIFY_TOKEN: 'verify',
};
const PRODUCTION_BASE: RawEnv = {
  VERCEL_ENV: 'production',
  NEXT_PUBLIC_SITE_URL: 'https://telanganaenotary.com',
  NEXT_PUBLIC_SANITY_PROJECT_ID: 'abc123',
  NEXT_PUBLIC_SANITY_DATASET: 'production',
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'site-key',
  SANITY_WEBHOOK_SECRET: 's',
  TURNSTILE_SECRET_KEY: 'real-secret',
  ADMIN_ALERT_EMAIL: 'one@example.com,two@example.com',
  LOG_HASH_SECRET: 'hash-secret',
  ...UPSTASH,
  ...RESEND,
};

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  resetServerEnvForTests();
  resetContainerForTests();
});

describe('buildEnquiryDeps: development fallbacks', () => {
  it('wires the no-op repository, console gateways and in-memory stores when nothing is configured', () => {
    const deps = buildEnquiryDeps(env());
    expect(deps.repo).toBeInstanceOf(NoOpEnquiryRepository);
    expect(deps.email).toBeInstanceOf(ConsoleEmailGateway);
    expect(deps.whatsapp).toBeInstanceOf(ConsoleWhatsAppGateway);
    expect(deps.rateLimiter).toBeInstanceOf(MemoryRateLimiter);
    expect(deps.kv).toBeInstanceOf(MemoryKeyValueStore);
    expect(deps.captcha).toBeInstanceOf(TurnstileCaptchaVerifier);
  });

  it('allows localhost origins outside production, and the dev admin inbox', () => {
    const deps = buildEnquiryDeps(env());
    expect(deps.allowedOrigins).toContain('http://localhost:3000');
    expect(deps.config.adminEmails).toEqual(['dev-inbox@example.com']);
    expect(deps.config.archiveEmail).toBeUndefined();
  });

  it('skips admin WhatsApp (not configured) and keeps the customer kill switch off by default', () => {
    const { config } = buildEnquiryDeps(env());
    expect(config.adminWhatsAppRecipient).toBeUndefined();
    expect(config.customerWhatsApp).toEqual({ enabled: false, countries: ['IN'], dailyCap: 100 });
    expect(config.adminDailyCap).toBe(300);
  });

  it('mixes: configured Upstash with console email and WhatsApp', () => {
    const deps = buildEnquiryDeps(env(UPSTASH));
    expect(deps.rateLimiter).toBeInstanceOf(UpstashRateLimiter);
    expect(deps.kv).toBeInstanceOf(UpstashKeyValueStore);
    expect(deps.email).toBeInstanceOf(ConsoleEmailGateway);
    expect(deps.whatsapp).toBeInstanceOf(ConsoleWhatsAppGateway);
  });

  it('uses the in-memory pair when only one Upstash variable is set', () => {
    const deps = buildEnquiryDeps(env({ UPSTASH_REDIS_REST_URL: 'https://example.upstash.io' }));
    expect(deps.rateLimiter).toBeInstanceOf(MemoryRateLimiter);
    expect(deps.kv).toBeInstanceOf(MemoryKeyValueStore);
  });
});

describe('buildEnquiryDeps: configured vendors', () => {
  const full = () => buildEnquiryDeps(env({ ...PRODUCTION_BASE, ...WHATSAPP, VERCEL_ENV: 'preview', ADMIN_ARCHIVE_EMAIL: 'archive@example.com' }));

  it('binds Resend, Meta, Upstash and Turnstile', () => {
    const deps = full();
    expect(deps.email).toBeInstanceOf(ResendEmailGateway);
    expect(deps.whatsapp).toBeInstanceOf(MetaWhatsAppGateway);
    expect(deps.rateLimiter).toBeInstanceOf(UpstashRateLimiter);
    expect(deps.kv).toBeInstanceOf(UpstashKeyValueStore);
    expect(deps.captcha).toBeInstanceOf(TurnstileCaptchaVerifier);
    expect(deps.repo).toBeInstanceOf(NoOpEnquiryRepository);
  });

  it('passes the admin addresses, archive BCC, recipient (with "+") and caps through to the dispatch config', () => {
    const { config } = buildEnquiryDeps(
      env({ ...PRODUCTION_BASE, ...WHATSAPP, ADMIN_ARCHIVE_EMAIL: 'archive@example.com', WHATSAPP_CUSTOMER_ENABLED: 'true', WHATSAPP_CUSTOMER_COUNTRIES: 'in, ae', WHATSAPP_DAILY_CAP_CUSTOMER: '40', WHATSAPP_DAILY_CAP_ADMIN: '90' }),
    );
    expect(config).toEqual({
      adminEmails: ['one@example.com', 'two@example.com'],
      archiveEmail: 'archive@example.com',
      adminWhatsAppRecipient: '+919000000001',
      adminDailyCap: 90,
      customerWhatsApp: { enabled: true, countries: ['IN', 'AE'], dailyCap: 40 },
    });
  });

  it('normalises the admin phone whatever its format, and accepts the legacy name', () => {
    for (const value of ['+919000000001', '+91 90000 00001', '09000000001']) {
      expect(buildEnquiryDeps(env({ ...PRODUCTION_BASE, ...WHATSAPP, WHATSAPP_ADMIN_PHONE: value })).config.adminWhatsAppRecipient).toBe('+919000000001');
    }
    const legacy = { ...PRODUCTION_BASE, ...WHATSAPP, WHATSAPP_ADMIN_PHONE: undefined, WHATSAPP_ADMIN_RECIPIENT: '919000000002' };
    expect(buildEnquiryDeps(env(legacy)).config.adminWhatsAppRecipient).toBe('+919000000002');
  });

  it('skips only the admin alert when the admin phone is the Cloud API sender (self-loop)', () => {
    const deps = buildEnquiryDeps(env({ ...PRODUCTION_BASE, ...WHATSAPP, WHATSAPP_SENDER_PHONE: '+91 90000 00001', WHATSAPP_CUSTOMER_ENABLED: 'true' }));
    expect(deps.whatsapp).toBeInstanceOf(MetaWhatsAppGateway);
    expect(deps.config.adminWhatsAppRecipient).toBeUndefined();
    expect(deps.config.customerWhatsApp.enabled).toBe(true);
  });

  it('skips only the admin alert when the admin phone is not an Indian mobile', () => {
    const deps = buildEnquiryDeps(env({ ...PRODUCTION_BASE, ...WHATSAPP, WHATSAPP_ADMIN_PHONE: '040 2345 6789', WHATSAPP_CUSTOMER_ENABLED: 'true' }));
    expect(deps.whatsapp).toBeInstanceOf(MetaWhatsAppGateway);
    expect(deps.config.adminWhatsAppRecipient).toBeUndefined();
    expect(deps.config.customerWhatsApp.enabled).toBe(true);
  });

  it('allows exactly one origin in production: the site origin, with no extra localhost entry', () => {
    // siteUrl is read from NEXT_PUBLIC_SITE_URL when the module loads, which is unset here (so it is localhost).
    expect(buildEnquiryDeps(env({ ...PRODUCTION_BASE, ...WHATSAPP })).allowedOrigins).toHaveLength(1);
    expect(buildEnquiryDeps(env()).allowedOrigins).toContain('http://localhost:3000'); // deduplicated against the site origin
  });
});

describe('buildEnquiryDeps: production without WhatsApp credentials', () => {
  const noWhatsApp = () => buildEnquiryDeps(env({ ...PRODUCTION_BASE, WHATSAPP_CUSTOMER_ENABLED: 'true', WHATSAPP_ADMIN_PHONE: '919000000001' }));

  it('never binds the console gateway, because it reports "accepted" for a message that is not sent', async () => {
    const { whatsapp } = noWhatsApp();
    expect(whatsapp).not.toBeInstanceOf(ConsoleWhatsAppGateway);
    expect(whatsapp.channel).toBe('whatsapp');
  });

  it('switches admin and customer WhatsApp off even when the flag and a recipient are set', () => {
    const { config } = noWhatsApp();
    expect(config.adminWhatsAppRecipient).toBeUndefined();
    expect(config.customerWhatsApp.enabled).toBe(false);
  });

  it('answers any send with skipped("not_configured")', async () => {
    const { whatsapp } = noWhatsApp();
    const outcome = await whatsapp.send(
      { channel: 'whatsapp', toE164: '+15555550100' as never, template: 'visitor_enquiry_confirmation', params: [], idempotencyKey: 'k' },
      new AbortController().signal,
    );
    expect(outcome).toMatchObject({ state: 'skipped', reason: 'not_configured' });
    expect(Number.isNaN(Date.parse(outcome.at))).toBe(false);
  });
});

describe('buildEnquiryDeps: shared helpers', () => {
  it('injects the phone type check and the hashing helpers from their modules', () => {
    const deps = buildEnquiryDeps(env());
    expect(deps.isAcceptedPhoneType).toBe(isAcceptedPhoneType);
    expect(deps.hmac).toBe(hmacHex);
    expect(deps.sha256).toBe(sha256Hex);
    expect(deps.canonicalJson).toBe(canonicalJson);
  });

  it('hashes with LOG_HASH_SECRET: the same input gives the same HMAC, and a different secret does not', () => {
    vi.stubEnv('LOG_HASH_SECRET', 'secret-a');
    resetServerEnvForTests();
    const first = hmacHex('919000000001');
    expect(hmacHex('919000000001')).toBe(first);
    vi.stubEnv('LOG_HASH_SECRET', 'secret-b');
    resetServerEnvForTests();
    expect(hmacHex('919000000001')).not.toBe(first);
  });

  it('computes the notice hash from the exact consent copy', () => {
    expect(buildEnquiryDeps(env()).noticeTextSha256).toBe(sha256Hex(consentNoticeText(forms.consent)));
  });

  it('uses a clock that returns a fresh Date', () => {
    const { now } = buildEnquiryDeps(env());
    expect(now()).toBeInstanceOf(Date);
    expect(Math.abs(now().getTime() - Date.now())).toBeLessThan(1000);
  });
});

describe('getEnquiryDeps', () => {
  it('reads getServerEnv() once and memoises the result until reset', () => {
    vi.stubEnv('WHATSAPP_CUSTOMER_ENABLED', 'true');
    vi.stubEnv('WHATSAPP_DAILY_CAP_CUSTOMER', '7');
    resetServerEnvForTests();
    resetContainerForTests();

    const first = getEnquiryDeps();
    expect(getEnquiryDeps()).toBe(first);
    expect(first.config.customerWhatsApp).toMatchObject({ enabled: true, dailyCap: 7 });
    expect(getServerEnv().WHATSAPP_DAILY_CAP_CUSTOMER).toBe(7);

    resetContainerForTests();
    expect(getEnquiryDeps()).not.toBe(first);
  });
});
