import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getServerEnv, parseServerEnv, resetServerEnvForTests, type RawEnv } from '@/lib/env/server';

const NO_PHONE = { businessPhone: null } as const;

const PUBLIC_VARS: RawEnv = {
  NEXT_PUBLIC_SITE_URL: 'https://telanganaenotary.com',
  NEXT_PUBLIC_SANITY_PROJECT_ID: 'abc123',
  NEXT_PUBLIC_SANITY_DATASET: 'production',
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'site-key',
};

const SERVER_VARS: RawEnv = {
  SANITY_WEBHOOK_SECRET: 's',
  TURNSTILE_SECRET_KEY: 't',
  UPSTASH_REDIS_REST_URL: 'https://example.upstash.io',
  UPSTASH_REDIS_REST_TOKEN: 'u',
  RESEND_API_KEY: 'r',
  EMAIL_FROM: 'noreply@mail.example.com',
  EMAIL_REPLY_TO: 'support@example.com',
  ADMIN_ALERT_EMAIL: 'one@example.com',
  LOG_HASH_SECRET: 'hash',
};

const WHATSAPP_VARS: RawEnv = {
  WHATSAPP_ACCESS_TOKEN: 'wa',
  WHATSAPP_PHONE_NUMBER_ID: '123456789012',
  WHATSAPP_ADMIN_RECIPIENT: '919000000001',
  WHATSAPP_TEMPLATE_ADMIN: 'admin_new_enquiry_v1',
  WHATSAPP_TEMPLATE_CUSTOMER: 'customer_enquiry_ack_v1',
  WHATSAPP_TEMPLATE_LANG: 'en',
  WHATSAPP_GRAPH_VERSION: 'v23.0',
  WHATSAPP_APP_SECRET: 'app',
  WHATSAPP_VERIFY_TOKEN: 'verify',
};

const PROD: RawEnv = { VERCEL_ENV: 'production', ...PUBLIC_VARS, ...SERVER_VARS, ...WHATSAPP_VARS };

function without(env: RawEnv, ...keys: string[]): RawEnv {
  return Object.fromEntries(Object.entries(env).filter(([k]) => !keys.includes(k)));
}

describe('parseServerEnv (development)', () => {
  it('accepts an empty environment and reports every fallback', () => {
    const env = parseServerEnv({}, NO_PHONE);
    expect(env.isProduction).toBe(false);
    expect(env.fallbacks).toEqual({ turnstile: true, rateLimitStore: true, email: true, whatsapp: true, sanityWebhook: true });
    expect(env.TURNSTILE_SECRET_KEY).toBe('1x0000000000000000000000000000000AA');
    expect(env.ADMIN_ALERT_EMAIL).toHaveLength(1);
    expect(env.EMAIL_FROM).toBe('noreply@mail.telanganaenotary.com');
    expect(env.LOG_HASH_SECRET.length).toBeGreaterThan(10);
  });

  it('applies defaults for the optional switches', () => {
    const env = parseServerEnv({}, NO_PHONE);
    expect(env.WHATSAPP_CUSTOMER_ENABLED).toBe(false);
    expect(env.WHATSAPP_CUSTOMER_COUNTRIES).toEqual(['IN']);
    expect(env.WHATSAPP_DAILY_CAP_CUSTOMER).toBe(100);
    expect(env.WHATSAPP_DAILY_CAP_ADMIN).toBe(300);
  });

  it('treats empty strings as unset', () => {
    const env = parseServerEnv({ RESEND_API_KEY: '', SANITY_WEBHOOK_SECRET: '  ' }, NO_PHONE);
    expect(env.fallbacks.email).toBe(true);
    expect(env.fallbacks.sanityWebhook).toBe(true);
  });

  it('clears fallback flags when everything is configured', () => {
    const env = parseServerEnv({ ...SERVER_VARS, ...WHATSAPP_VARS }, NO_PHONE);
    expect(env.fallbacks).toEqual({ turnstile: false, rateLimitStore: false, email: false, whatsapp: false, sanityWebhook: false });
  });

  it('still rejects present-but-invalid values', () => {
    expect(() => parseServerEnv({ ADMIN_ALERT_EMAIL: 'not-an-email' }, NO_PHONE)).toThrow(/ADMIN_ALERT_EMAIL/);
    expect(() => parseServerEnv({ ADMIN_ALERT_EMAIL: 'a@x.com,b@x.com,c@x.com,d@x.com' }, NO_PHONE)).toThrow(/ADMIN_ALERT_EMAIL/);
    expect(() => parseServerEnv({ WHATSAPP_GRAPH_VERSION: '23' }, NO_PHONE)).toThrow(/WHATSAPP_GRAPH_VERSION/);
  });

  it('parses comma-separated lists', () => {
    const env = parseServerEnv({ ADMIN_ALERT_EMAIL: 'a@x.com, b@x.com', WHATSAPP_CUSTOMER_COUNTRIES: 'in, ae' }, NO_PHONE);
    expect(env.ADMIN_ALERT_EMAIL).toEqual(['a@x.com', 'b@x.com']);
    expect(env.WHATSAPP_CUSTOMER_COUNTRIES).toEqual(['IN', 'AE']);
  });
});

describe('parseServerEnv (production)', () => {
  it('accepts a complete environment', () => {
    const env = parseServerEnv(PROD, NO_PHONE);
    expect(env.isProduction).toBe(true);
    expect(env.fallbacks.whatsapp).toBe(false);
  });

  it.each([
    'NEXT_PUBLIC_SITE_URL',
    'NEXT_PUBLIC_SANITY_PROJECT_ID',
    'SANITY_WEBHOOK_SECRET',
    'TURNSTILE_SECRET_KEY',
    'UPSTASH_REDIS_REST_TOKEN',
    'RESEND_API_KEY',
    'EMAIL_FROM',
    'ADMIN_ALERT_EMAIL',
    'LOG_HASH_SECRET',
    'WHATSAPP_ACCESS_TOKEN',
    'WHATSAPP_VERIFY_TOKEN',
  ])('requires %s', (key) => {
    expect(() => parseServerEnv(without(PROD, key), NO_PHONE)).toThrow(new RegExp(key));
  });

  it('does not require ADMIN_ARCHIVE_EMAIL or the WhatsApp switches', () => {
    expect(() => parseServerEnv(PROD, NO_PHONE)).not.toThrow();
  });

  it('allows omitting every WhatsApp variable when 2+ alert addresses are listed', () => {
    const raw = { ...without(PROD, ...Object.keys(WHATSAPP_VARS)), ADMIN_ALERT_EMAIL: 'a@x.com,b@x.com' };
    const env = parseServerEnv(raw, NO_PHONE);
    expect(env.fallbacks.whatsapp).toBe(true);
  });

  it('still requires WhatsApp variables with a single alert address', () => {
    const raw = without(PROD, ...Object.keys(WHATSAPP_VARS));
    expect(() => parseServerEnv(raw, NO_PHONE)).toThrow(/WHATSAPP_/);
  });

  it('does not leak values in error messages', () => {
    try {
      parseServerEnv({ ...PROD, WHATSAPP_ADMIN_RECIPIENT: 'secret-not-a-number' }, NO_PHONE);
      expect.unreachable();
    } catch (error) {
      expect(String(error)).toContain('WHATSAPP_ADMIN_RECIPIENT');
      expect(String(error)).not.toContain('secret-not-a-number');
    }
  });

  describe('BUSINESS_PHONE_E164 vs WHATSAPP_ADMIN_RECIPIENT', () => {
    it('is skipped when the business number is absent', () => {
      expect(() => parseServerEnv(PROD, { businessPhone: null })).not.toThrow();
    });

    it('passes when the numbers differ', () => {
      expect(() => parseServerEnv(PROD, { businessPhone: '+919000000002' })).not.toThrow();
    });

    it('fails when the national digits match, whatever the formatting', () => {
      expect(() => parseServerEnv(PROD, { businessPhone: '+91 90000 00001' })).toThrow(/WHATSAPP_ADMIN_RECIPIENT/);
      expect(() => parseServerEnv(PROD, { businessPhone: '+919000000001' })).toThrow(/BUSINESS_PHONE_E164/);
    });

    it('is not enforced outside production', () => {
      const raw = { ...SERVER_VARS, ...WHATSAPP_VARS };
      expect(() => parseServerEnv(raw, { businessPhone: '+919000000001' })).not.toThrow();
    });

    it('is skipped in production when WhatsApp is omitted', () => {
      const raw = { ...without(PROD, ...Object.keys(WHATSAPP_VARS)), ADMIN_ALERT_EMAIL: 'a@x.com,b@x.com' };
      expect(() => parseServerEnv(raw, { businessPhone: '+919000000001' })).not.toThrow();
    });
  });
});

describe('getServerEnv', () => {
  beforeEach(() => {
    resetServerEnvForTests();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    resetServerEnvForTests();
  });

  it('memoises until reset', () => {
    vi.stubEnv('RESEND_API_KEY', 'first');
    const first = getServerEnv();
    vi.stubEnv('RESEND_API_KEY', 'second');
    expect(getServerEnv()).toBe(first);
    expect(getServerEnv().RESEND_API_KEY).toBe('first');
    resetServerEnvForTests();
    expect(getServerEnv().RESEND_API_KEY).toBe('second');
  });

  it('logs one warning for development fallbacks, with no values', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    getServerEnv();
    getServerEnv();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('env.fallback');
  });
});
