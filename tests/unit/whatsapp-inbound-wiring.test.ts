import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BUSINESS_PHONE_E164 } from '@/data/site';
import { ConsoleWhatsAppSessionSender, unconfiguredSessionSender } from '@/lib/adapters/console/whatsapp-session-sender';
import { MetaWhatsAppSessionSender } from '@/lib/adapters/meta-whatsapp/session-sender';
import { QStashDigestScheduler, QStashFlushSignatureVerifier } from '@/lib/adapters/upstash/qstash';
import { buildEnquiryDeps, buildWhatsAppInboundDeps, resetContainerForTests } from '@/lib/container';
import { parseServerEnv, resetServerEnvForTests, type RawEnv } from '@/lib/env/server';
import { formatBusinessPhone } from '@/lib/business-phone';

const QSTASH: RawEnv = { QSTASH_TOKEN: 'q', QSTASH_CURRENT_SIGNING_KEY: 'c', QSTASH_NEXT_SIGNING_KEY: 'n' };
const businessDigits = BUSINESS_PHONE_E164.slice(1);
const wire = (raw: RawEnv) => {
  const env = parseServerEnv(raw);
  return buildWhatsAppInboundDeps(env, buildEnquiryDeps(env));
};

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
  resetServerEnvForTests();
  resetContainerForTests();
});

describe('parseServerEnv: inbound WhatsApp digest variables', () => {
  it('defaults the digest settings and the canonical origin', () => {
    const env = parseServerEnv({});
    expect(env).toMatchObject({
      WHATSAPP_DIGEST_DELAY_SECONDS: 120,
      WHATSAPP_DIGEST_DAILY_CAP: 30,
      WHATSAPP_DIGEST_SENDER_DAILY_CAP: 3,
      WHATSAPP_REPLY_COOLDOWN_SECONDS: 300,
      SITE_URL: 'https://telanganaenotary.com',
      QSTASH_TOKEN: undefined,
      QSTASH_CURRENT_SIGNING_KEY: undefined,
      QSTASH_NEXT_SIGNING_KEY: undefined,
    });
  });

  it('reads valid values and falls back to the default for out-of-range or malformed ones, never throwing', () => {
    expect(parseServerEnv({ WHATSAPP_DIGEST_DELAY_SECONDS: '60', WHATSAPP_DIGEST_DAILY_CAP: '10', WHATSAPP_DIGEST_SENDER_DAILY_CAP: '2', WHATSAPP_REPLY_COOLDOWN_SECONDS: '600' })).toMatchObject({
      WHATSAPP_DIGEST_DELAY_SECONDS: 60,
      WHATSAPP_DIGEST_DAILY_CAP: 10,
      WHATSAPP_DIGEST_SENDER_DAILY_CAP: 2,
      WHATSAPP_REPLY_COOLDOWN_SECONDS: 600,
    });
    expect(parseServerEnv({ WHATSAPP_DIGEST_DELAY_SECONDS: '1', WHATSAPP_DIGEST_DAILY_CAP: '500', WHATSAPP_REPLY_COOLDOWN_SECONDS: 'abc' })).toMatchObject({
      WHATSAPP_DIGEST_DELAY_SECONDS: 120,
      WHATSAPP_DIGEST_DAILY_CAP: 30,
      WHATSAPP_REPLY_COOLDOWN_SECONDS: 300,
    });
  });

  it('prefers WHATSAPP_WEBHOOK_VERIFY_TOKEN and still reads the earlier WHATSAPP_VERIFY_TOKEN', () => {
    expect(parseServerEnv({ WHATSAPP_WEBHOOK_VERIFY_TOKEN: 'new', WHATSAPP_VERIFY_TOKEN: 'old' }).WHATSAPP_VERIFY_TOKEN).toBe('new');
    expect(parseServerEnv({ WHATSAPP_VERIFY_TOKEN: 'old' }).WHATSAPP_VERIFY_TOKEN).toBe('old');
  });

  it('exposes the sender number (normalised) for the self-loop guard', () => {
    expect(parseServerEnv({ WHATSAPP_SENDER_PHONE: `+${businessDigits}` }).WHATSAPP_SENDER_PHONE).toBe(businessDigits);
  });

  it('does not fail a production build when the QStash and digest variables are unset', () => {
    const env = parseServerEnv({
      VERCEL_ENV: 'production',
      NEXT_PUBLIC_SITE_URL: 'https://telanganaenotary.com',
      NEXT_PUBLIC_SANITY_PROJECT_ID: 'abc',
      NEXT_PUBLIC_SANITY_DATASET: 'production',
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'k',
      SANITY_WEBHOOK_SECRET: 's',
      TURNSTILE_SECRET_KEY: 't',
      UPSTASH_REDIS_REST_URL: 'https://example.upstash.io',
      UPSTASH_REDIS_REST_TOKEN: 'u',
      RESEND_API_KEY: 'r',
      EMAIL_FROM: 'a@example.com',
      EMAIL_REPLY_TO: 'b@example.com',
      ADMIN_ALERT_EMAIL: 'c@example.com',
      LOG_HASH_SECRET: 'h',
    });
    expect(env.isProduction).toBe(true);
    expect(env.QSTASH_TOKEN).toBeUndefined();
  });
});

describe('buildWhatsAppInboundDeps', () => {
  it('in development: no scheduler or verifier without QStash, console replies, nothing contacted', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const deps = wire({});
    expect(deps.scheduler).toBeNull();
    expect(deps.verifier).toBeNull();
    expect(deps.sender).toBeInstanceOf(ConsoleWhatsAppSessionSender);
    expect(deps.config).toMatchObject({ digestDelaySec: 120, digestDailyCap: 30, digestSenderDailyCap: 3, replyCooldownSec: 300, adminEmails: ['dev-inbox@example.com'] });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('wires QStash for the canonical https origin and the Meta sender when configured', () => {
    const deps = wire({ ...QSTASH, NEXT_PUBLIC_SITE_URL: 'https://telanganaenotary.com', WHATSAPP_ACCESS_TOKEN: 't', WHATSAPP_PHONE_NUMBER_ID: '123456789012' });
    expect(deps.scheduler).toBeInstanceOf(QStashDigestScheduler);
    expect(deps.verifier).toBeInstanceOf(QStashFlushSignatureVerifier);
    expect(deps.sender).toBeInstanceOf(MetaWhatsAppSessionSender);
  });

  it('never schedules callbacks to a local origin', () => {
    expect(wire({ ...QSTASH, NEXT_PUBLIC_SITE_URL: 'http://localhost:3000' }).scheduler).toBeNull();
  });

  it('skips replies in production without Cloud API credentials', () => {
    const deps = wire({ VERCEL_ENV: 'production', NEXT_PUBLIC_SITE_URL: 'https://telanganaenotary.com', NEXT_PUBLIC_SANITY_PROJECT_ID: 'a', NEXT_PUBLIC_SANITY_DATASET: 'p', NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'k', SANITY_WEBHOOK_SECRET: 's', TURNSTILE_SECRET_KEY: 't', UPSTASH_REDIS_REST_URL: 'https://example.upstash.io', UPSTASH_REDIS_REST_TOKEN: 'u', RESEND_API_KEY: 'r', EMAIL_FROM: 'a@example.com', EMAIL_REPLY_TO: 'b@example.com', ADMIN_ALERT_EMAIL: 'c@example.com', LOG_HASH_SECRET: 'h' });
    expect(deps.sender).toBe(unconfiguredSessionSender);
  });

  it('shows WHATSAPP_ADMIN_PHONE to customers only when it is the public business line', () => {
    expect(wire({ WHATSAPP_ADMIN_PHONE: businessDigits }).config.responder.supportPhoneDisplay).toBe(formatBusinessPhone(BUSINESS_PHONE_E164));
    const last = Number(businessDigits.slice(-1));
    const other = `${businessDigits.slice(0, -1)}${(last + 1) % 10}`;
    expect(wire({ WHATSAPP_ADMIN_PHONE: other }).config.responder.supportPhoneDisplay).toBeUndefined();
  });

  it('keeps the WHATSAPP_SENDER_PHONE !== WHATSAPP_ADMIN_PHONE self-loop guard', () => {
    const env = parseServerEnv({ WHATSAPP_ADMIN_PHONE: businessDigits, WHATSAPP_SENDER_PHONE: businessDigits });
    expect(env.WHATSAPP_ADMIN_PHONE).toBeUndefined();
    expect(env.whatsappIssues).toContain('WHATSAPP_ADMIN_PHONE:equals_sender');
    const deps = buildWhatsAppInboundDeps(env, buildEnquiryDeps(env));
    expect(deps.senderPhone).toBe(businessDigits);
    expect(deps.config.responder.supportPhoneDisplay).toBeUndefined();
  });
});
