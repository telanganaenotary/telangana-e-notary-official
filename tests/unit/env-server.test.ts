import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getServerEnv, parseServerEnv, resetServerEnvForTests, type RawEnv } from '@/lib/env/server';
import { BUSINESS_PHONE_E164 } from '@/data/site';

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
  WHATSAPP_ADMIN_PHONE: '919000000001',
  WHATSAPP_TEMPLATE_LANG: 'en',
  WHATSAPP_API_VERSION: 'v25.0',
  WHATSAPP_APP_SECRET: 'app',
  WHATSAPP_VERIFY_TOKEN: 'verify',
};

const PROD: RawEnv = { VERCEL_ENV: 'production', ...PUBLIC_VARS, ...SERVER_VARS, ...WHATSAPP_VARS };

function without(env: RawEnv, ...keys: string[]): RawEnv {
  return Object.fromEntries(Object.entries(env).filter(([k]) => !keys.includes(k)));
}

describe('parseServerEnv (development)', () => {
  it('accepts an empty environment and reports every fallback', () => {
    const env = parseServerEnv({});
    expect(env.isProduction).toBe(false);
    expect(env.fallbacks).toEqual({ turnstile: true, rateLimitStore: true, email: true, whatsapp: true, sanityWebhook: true });
    expect(env.TURNSTILE_SECRET_KEY).toBe('1x0000000000000000000000000000000AA');
    expect(env.ADMIN_ALERT_EMAIL).toHaveLength(1);
    expect(env.EMAIL_FROM).toBe('noreply@mail.telanganaenotary.com');
    expect(env.LOG_HASH_SECRET.length).toBeGreaterThan(10);
  });

  it('applies defaults for the optional switches', () => {
    const env = parseServerEnv({});
    expect(env.WHATSAPP_CUSTOMER_ENABLED).toBe(false);
    expect(env.WHATSAPP_CUSTOMER_COUNTRIES).toEqual(['IN']);
    expect(env.WHATSAPP_DAILY_CAP_CUSTOMER).toBe(100);
    expect(env.WHATSAPP_DAILY_CAP_ADMIN).toBe(300);
  });

  it('treats empty strings as unset', () => {
    const env = parseServerEnv({ RESEND_API_KEY: '', SANITY_WEBHOOK_SECRET: '  ' });
    expect(env.fallbacks.email).toBe(true);
    expect(env.fallbacks.sanityWebhook).toBe(true);
  });

  it('clears fallback flags when everything is configured', () => {
    const env = parseServerEnv({ ...SERVER_VARS, ...WHATSAPP_VARS });
    expect(env.fallbacks).toEqual({ turnstile: false, rateLimitStore: false, email: false, whatsapp: false, sanityWebhook: false });
  });

  it('still rejects present-but-invalid values', () => {
    expect(() => parseServerEnv({ ADMIN_ALERT_EMAIL: 'not-an-email' })).toThrow(/ADMIN_ALERT_EMAIL/);
    expect(() => parseServerEnv({ ADMIN_ALERT_EMAIL: 'a@x.com,b@x.com,c@x.com,d@x.com' })).toThrow(/ADMIN_ALERT_EMAIL/);
  });

  it('parses comma-separated lists', () => {
    const env = parseServerEnv({ ADMIN_ALERT_EMAIL: 'a@x.com, b@x.com', WHATSAPP_CUSTOMER_COUNTRIES: 'in, ae' });
    expect(env.ADMIN_ALERT_EMAIL).toEqual(['a@x.com', 'b@x.com']);
    expect(env.WHATSAPP_CUSTOMER_COUNTRIES).toEqual(['IN', 'AE']);
  });
});

describe('parseServerEnv (production)', () => {
  it('accepts a complete environment', () => {
    const env = parseServerEnv(PROD);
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
  ])('requires %s', (key) => {
    expect(() => parseServerEnv(without(PROD, key))).toThrow(new RegExp(key));
  });

  it('does not require ADMIN_ARCHIVE_EMAIL or the WhatsApp switches', () => {
    expect(() => parseServerEnv(PROD)).not.toThrow();
  });

  it('reports no WhatsApp issues when everything is set', () => {
    expect(parseServerEnv(PROD).whatsappIssues).toEqual([]);
  });

  it('never fails the build for missing WhatsApp variables: it lists them and switches WhatsApp off', () => {
    const env = parseServerEnv(without(PROD, ...Object.keys(WHATSAPP_VARS)));
    expect(env.fallbacks.whatsapp).toBe(true);
    expect(env.fallbacks.email).toBe(false); // Resend is unaffected
    expect(env.whatsappIssues).toEqual([
      'WHATSAPP_ACCESS_TOKEN:missing',
      'WHATSAPP_PHONE_NUMBER_ID:missing',
      'WHATSAPP_ADMIN_PHONE:missing',
      'WHATSAPP_APP_SECRET:missing',
      'WHATSAPP_VERIFY_TOKEN:missing',
    ]);
    expect(env.WHATSAPP_API_VERSION).toBe('v25.0');
    expect(env.WHATSAPP_TEMPLATE_LANG).toBe('en');
  });

  it('keeps sending (visitor confirmations) without an admin phone', () => {
    const env = parseServerEnv(without(PROD, 'WHATSAPP_ADMIN_PHONE'));
    expect(env.fallbacks.whatsapp).toBe(false);
    expect(env.WHATSAPP_ADMIN_PHONE).toBeUndefined();
    expect(env.whatsappIssues).toEqual(['WHATSAPP_ADMIN_PHONE:missing']);
  });

  it('degrades malformed WhatsApp values instead of throwing, and never echoes them', () => {
    const env = parseServerEnv(
      {
        ...PROD,
        WHATSAPP_ADMIN_PHONE: '040 2345 6789',
        WHATSAPP_PHONE_NUMBER_ID: 'abc',
        WHATSAPP_API_VERSION: '25',
        WHATSAPP_TEMPLATE_LANG: 'english',
        WHATSAPP_DAILY_CAP_ADMIN: '-4',
        WHATSAPP_CUSTOMER_COUNTRIES: 'india',
      },
    );
    expect(env.WHATSAPP_ADMIN_PHONE).toBeUndefined();
    expect(env.WHATSAPP_PHONE_NUMBER_ID).toBeUndefined();
    expect(env.fallbacks.whatsapp).toBe(true);
    expect(env.WHATSAPP_API_VERSION).toBe('v25.0');
    expect(env.WHATSAPP_TEMPLATE_LANG).toBe('en');
    expect(env.WHATSAPP_DAILY_CAP_ADMIN).toBe(300);
    expect(env.WHATSAPP_CUSTOMER_COUNTRIES).toEqual(['IN']);
    expect(env.whatsappIssues).toEqual([
      'WHATSAPP_PHONE_NUMBER_ID:invalid',
      'WHATSAPP_ADMIN_PHONE:invalid',
      'WHATSAPP_API_VERSION:invalid',
      'WHATSAPP_TEMPLATE_LANG:invalid',
    ]);
    expect(env.whatsappIssues.join()).not.toMatch(/2345|english/);
  });

  it('flags a template language other than en (Meta 132001), but honours it', () => {
    const env = parseServerEnv({ ...PROD, WHATSAPP_TEMPLATE_LANG: 'en_US' });
    expect(env.WHATSAPP_TEMPLATE_LANG).toBe('en_US');
    expect(env.whatsappIssues).toEqual(['WHATSAPP_TEMPLATE_LANG:not_en']);
  });

  it('normalises the admin phone to 91XXXXXXXXXX', () => {
    expect(parseServerEnv({ ...PROD, WHATSAPP_ADMIN_PHONE: '+91 90000 00001' }).WHATSAPP_ADMIN_PHONE).toBe('919000000001');
    expect(parseServerEnv({ ...PROD, WHATSAPP_ADMIN_PHONE: '09000000001' }).WHATSAPP_ADMIN_PHONE).toBe('919000000001');
  });

  it('reads the legacy names when the new ones are unset, and prefers the new ones', () => {
    const legacy = { ...without(PROD, 'WHATSAPP_ADMIN_PHONE', 'WHATSAPP_API_VERSION'), WHATSAPP_ADMIN_RECIPIENT: '919000000002', WHATSAPP_GRAPH_VERSION: 'v23.0' };
    const env = parseServerEnv(legacy);
    expect(env.WHATSAPP_ADMIN_PHONE).toBe('919000000002');
    expect(env.WHATSAPP_API_VERSION).toBe('v23.0');
    expect(env.whatsappIssues).toEqual([]);
    const both = parseServerEnv({ ...PROD, WHATSAPP_ADMIN_RECIPIENT: '919000000002', WHATSAPP_GRAPH_VERSION: 'v23.0' });
    expect(both.WHATSAPP_ADMIN_PHONE).toBe('919000000001');
    expect(both.WHATSAPP_API_VERSION).toBe('v25.0');
  });

  it.each([
    ['true', true],
    ['false', false],
    ['TRUE', false],
    ['1', false],
    ['yes', false],
  ])('WHATSAPP_CUSTOMER_ENABLED=%s gives %s without throwing', (value, expected) => {
    expect(parseServerEnv({ ...PROD, WHATSAPP_CUSTOMER_ENABLED: value }).WHATSAPP_CUSTOMER_ENABLED).toBe(expected);
  });

  it('does not leak values in error messages', () => {
    try {
      parseServerEnv({ ...PROD, ADMIN_ALERT_EMAIL: 'secret-not-an-email' });
      expect.unreachable();
    } catch (error) {
      expect(String(error)).toContain('ADMIN_ALERT_EMAIL');
      expect(String(error)).not.toContain('secret-not-an-email');
    }
  });

  describe('WHATSAPP_ADMIN_PHONE vs WHATSAPP_SENDER_PHONE (self-loop guard)', () => {
    const SENDER = '919000000009';

    it('passes when the admin recipient differs from the Cloud API sender', () => {
      const env = parseServerEnv({ ...PROD, WHATSAPP_SENDER_PHONE: SENDER });
      expect(env.WHATSAPP_ADMIN_PHONE).toBe('919000000001');
      expect(env.whatsappIssues).toEqual([]);
    });

    it('switches only the admin alert off when the recipient is the sender, whatever the formatting', () => {
      for (const sender of ['919000000001', '+91 90000 00001', '09000000001']) {
        const env = parseServerEnv({ ...PROD, WHATSAPP_SENDER_PHONE: sender });
        expect(env.WHATSAPP_ADMIN_PHONE).toBeUndefined();
        expect(env.fallbacks.whatsapp).toBe(false); // visitor confirmations can still be sent
        expect(env.whatsappIssues).toEqual(['WHATSAPP_ADMIN_PHONE:equals_sender']);
      }
    });

    it('accepts the public business line as the admin recipient (owner decision)', () => {
      const env = parseServerEnv({ ...PROD, WHATSAPP_ADMIN_PHONE: BUSINESS_PHONE_E164, WHATSAPP_SENDER_PHONE: SENDER });
      expect(env.WHATSAPP_ADMIN_PHONE).toBe(BUSINESS_PHONE_E164.replace(/\D/g, ''));
      expect(env.whatsappIssues).toEqual([]);
    });

    it('also guards the legacy WHATSAPP_ADMIN_RECIPIENT', () => {
      const legacy = { ...without(PROD, 'WHATSAPP_ADMIN_PHONE'), WHATSAPP_ADMIN_RECIPIENT: '919000000001', WHATSAPP_SENDER_PHONE: '919000000001' };
      expect(parseServerEnv(legacy).whatsappIssues).toEqual(['WHATSAPP_ADMIN_RECIPIENT:equals_sender']);
    });

    it('is skipped while WHATSAPP_SENDER_PHONE is unset, and flags a malformed one', () => {
      expect(parseServerEnv(PROD).whatsappIssues).toEqual([]);
      expect(parseServerEnv({ ...PROD, WHATSAPP_SENDER_PHONE: '040 2345 6789' }).whatsappIssues).toEqual(['WHATSAPP_SENDER_PHONE:invalid']);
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

  it('logs one env.whatsapp_degraded warning for a malformed WhatsApp value, with names only', () => {
    vi.stubEnv('WHATSAPP_API_VERSION', 'not-a-version');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    getServerEnv();
    getServerEnv();
    const lines = warn.mock.calls.map((c) => String(c[0]));
    expect(lines.filter((l) => l.includes('env.whatsapp_degraded'))).toHaveLength(1);
    expect(lines.join()).toContain('WHATSAPP_API_VERSION:invalid');
    expect(lines.join()).not.toContain('not-a-version');
  });

  it('logs the self-loop at error level, with names only', () => {
    vi.stubEnv('WHATSAPP_ADMIN_PHONE', '919000000001');
    vi.stubEnv('WHATSAPP_SENDER_PHONE', '+91 90000 00001');
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(getServerEnv().WHATSAPP_ADMIN_PHONE).toBeUndefined();
    const lines = error.mock.calls.map((c) => String(c[0]));
    expect(lines.filter((l) => l.includes('env.whatsapp_degraded'))).toHaveLength(1);
    expect(lines.join()).toContain('WHATSAPP_ADMIN_PHONE:equals_sender');
    expect(lines.join()).not.toMatch(/9000000001|90000 00001/);
  });

  it('logs one warning for development fallbacks, with no values', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    getServerEnv();
    getServerEnv();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('env.fallback');
  });
});
