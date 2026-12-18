import { describe, expect, it } from 'vitest';
import {
  DEDUP_TTL_S,
  IDEMPOTENCY_TTL_S,
  MIN_ELAPSED_MS,
  RATE_POLICIES,
  clientIp,
  customerWhatsAppSkipReason,
  dedupKey,
  dedupKeyParts,
  idempotencyKey,
  isAllowedOrigin,
  isBot,
  isCustomerWhatsAppEligible,
  isHoneypotFilled,
  istDay,
  rateChecks,
  turnstileAction,
  type CustomerWhatsAppFacts,
} from '@/lib/domain/enquiry/guards';
import { turnstileAction as clientSafeAction } from '@/lib/domain/enquiry/turnstile-action';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';
import { isAcceptedPhoneType } from '@/lib/phone-type';
import { canonicalJson, sha256Hex } from '@/lib/hash';
import { eBondDetails, parsed } from './helpers/enquiry-fixtures';

describe('bot traps', () => {
  it('flags a filled honeypot', () => {
    expect(isHoneypotFilled('http://spam.example')).toBe(true);
    expect(isHoneypotFilled('')).toBe(false);
    expect(isHoneypotFilled(undefined)).toBe(false);
    expect(isHoneypotFilled(5)).toBe(false);
  });

  it('flags a submission faster than 2,500 ms, and only below it', () => {
    expect(isBot('', MIN_ELAPSED_MS - 1)).toBe(true);
    expect(isBot('', MIN_ELAPSED_MS)).toBe(false);
    expect(isBot('x', 60_000)).toBe(true);
  });
});

describe('isAllowedOrigin', () => {
  const allowed = ['https://telanganaenotary.com', 'http://localhost:3000'];
  it('accepts an exact match only', () => {
    expect(isAllowedOrigin('https://telanganaenotary.com', allowed)).toBe(true);
    expect(isAllowedOrigin('http://localhost:3000', allowed)).toBe(true);
    expect(isAllowedOrigin('https://telanganaenotary.com.evil.test', allowed)).toBe(false);
    expect(isAllowedOrigin('https://telanganaenotary.com/', allowed)).toBe(false);
    expect(isAllowedOrigin(null, allowed)).toBe(false);
    expect(isAllowedOrigin('', allowed)).toBe(false);
  });
});

describe('clientIp', () => {
  it('takes the first x-forwarded-for value', () => {
    expect(clientIp('203.0.113.7, 10.0.0.1')).toBe('203.0.113.7');
  });
  it('returns null for a missing, empty or implausibly long value', () => {
    expect(clientIp(null)).toBeNull();
    expect(clientIp('')).toBeNull();
    expect(clientIp('x'.repeat(65))).toBeNull();
  });
});

describe('turnstileAction', () => {
  it('is enq_ plus the key with underscores, within 32 characters of [a-z0-9_-]', () => {
    for (const key of SERVICE_KEYS) {
      const action = turnstileAction(key);
      expect(action).toBe(`enq_${key.replaceAll('-', '_')}`);
      expect(action.length).toBeLessThanOrEqual(32);
      expect(action).toMatch(/^[a-z0-9_-]+$/);
    }
  });
  it('is the same function the client-safe module exports', () => {
    expect(turnstileAction).toBe(clientSafeAction);
  });
});

describe('RATE_POLICIES (docs/04 4.3)', () => {
  it('matches the table', () => {
    expect(RATE_POLICIES.ipShort).toMatchObject({ limit: 5, windowS: 600 });
    expect(RATE_POLICIES.ipDay).toMatchObject({ limit: 20, windowS: 86_400 });
    expect(RATE_POLICIES.phone).toMatchObject({ limit: 3, windowS: 86_400 });
    expect(RATE_POLICIES.email).toMatchObject({ limit: 3, windowS: 86_400 });
    expect(RATE_POLICIES.global).toMatchObject({ limit: 300, windowS: 3600 });
    expect(RATE_POLICIES.ipOutage).toMatchObject({ limit: 2, windowS: 3600 });
  });
  it('gives every policy a distinct id', () => {
    const ids = Object.values(RATE_POLICIES).map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('rateChecks', () => {
  it('applies IP (two windows), phone, email and the global breaker', () => {
    const checks = rateChecks({ ipHash: 'ip', phoneHash: 'ph', emailHash: 'em', captchaOutage: false });
    expect(checks.map((c) => `${c.key}|${c.policy.id}`)).toEqual([
      'rl:ip:ip|ip-10m',
      'rl:ip:ip|ip-24h',
      'rl:ph:ph|phone-24h',
      'rl:em:em|email-24h',
      'rl:global|global-1h',
    ]);
  });
  it('adds the outage policy during a Turnstile outage', () => {
    const checks = rateChecks({ ipHash: 'ip', phoneHash: 'ph', emailHash: null, captchaOutage: true });
    expect(checks.map((c) => c.key)).toContain('rl:ip:outage:ip');
    expect(checks.map((c) => c.key)).not.toContain('rl:em:null');
  });
  it('skips the IP limits when there is no IP', () => {
    const checks = rateChecks({ ipHash: null, phoneHash: 'ph', emailHash: null, captchaOutage: true });
    expect(checks.map((c) => c.key)).toEqual(['rl:ph:ph', 'rl:global']);
  });
});

describe('dedup and idempotency keys', () => {
  const hashers = { sha256: sha256Hex, canonicalJson };

  it('builds the key names and TTLs from docs/04 4.4', () => {
    expect(idempotencyKey('abc')).toBe('idem:abc');
    expect(dedupKey('h')).toBe('dd:h');
    expect(IDEMPOTENCY_TTL_S).toBe(86_400);
    expect(DEDUP_TTL_S).toBe(300);
  });

  it('is the same for the same phone, service and details, whatever the submission metadata', () => {
    const a = parsed('affidavit');
    const b = parsed('affidavit', undefined, (p) => {
      (p.meta as Record<string, unknown>).idempotencyKey = '11111111-2222-4333-8444-555555555555';
      (p.meta as Record<string, unknown>).elapsedMs = 9999;
    });
    expect(dedupKeyParts(a, hashers)).toBe(dedupKeyParts(b, hashers));
  });

  it('differs when the details, phone or service differ', () => {
    const base = dedupKeyParts(parsed('e-bond-paper'), hashers);
    expect(dedupKeyParts(parsed('e-bond-paper', eBondDetails({ quantity: 3 })), hashers)).not.toBe(base);
    expect(
      dedupKeyParts(
        parsed('e-bond-paper', undefined, (p) => {
          (p.contact as Record<string, unknown>).phone = { country: 'IN', national: '9123456789' };
        }),
        hashers,
      ),
    ).not.toBe(base);
    expect(dedupKeyParts(parsed('affidavit'), hashers)).not.toBe(base);
  });
});

describe('customer WhatsApp eligibility (docs/04 8.4)', () => {
  const ok: CustomerWhatsAppFacts = {
    enabled: true,
    httpStatus: 200,
    whatsappOptIn: true,
    turnstile: 'verified',
    duplicate: false,
    phoneTypeAccepted: true,
    country: 'IN',
    allowedCountries: ['IN'],
    optedOut: false,
    firstInWindow: true,
    dailyCount: 5,
    dailyCap: 100,
  };

  it('is eligible when every condition holds', () => {
    expect(customerWhatsAppSkipReason(ok)).toBeNull();
    expect(isCustomerWhatsAppEligible(ok)).toBe(true);
  });

  it.each<[string, Partial<CustomerWhatsAppFacts>, string]>([
    ['kill switch off', { enabled: false }, 'disabled'],
    ['not a 200', { httpStatus: 503 }, 'request_not_accepted'],
    ['a duplicate', { duplicate: true }, 'request_not_accepted'],
    ['no opt-in', { whatsappOptIn: false }, 'no_opt_in'],
    ['Turnstile outage', { turnstile: 'unverified_outage' }, 'turnstile_not_verified'],
    ['Turnstile test key', { turnstile: 'test' }, 'turnstile_not_verified'],
    ['country not allowed', { country: 'AE' }, 'country_not_allowed'],
    ['landline', { phoneTypeAccepted: false }, 'phone_type'],
    ['replied STOP', { optedOut: true }, 'opted_out'],
    ['messaged in the last 24 h', { firstInWindow: false }, 'recently_messaged'],
    ['past the daily cap', { dailyCount: 101 }, 'daily_cap'],
  ])('is not eligible: %s', (_name, patch, reason) => {
    expect(customerWhatsAppSkipReason({ ...ok, ...patch })).toBe(reason);
    expect(isCustomerWhatsAppEligible({ ...ok, ...patch })).toBe(false);
  });

  it('allows exactly the cap-th message', () => {
    expect(customerWhatsAppSkipReason({ ...ok, dailyCount: 100 })).toBeNull();
  });
});

describe('istDay', () => {
  it('uses the India calendar', () => {
    expect(istDay(new Date('2026-12-17T20:00:00Z'))).toBe('2026-12-18');
    expect(istDay(new Date('2026-12-17T10:00:00Z'))).toBe('2026-12-17');
  });
});

describe('isAcceptedPhoneType (server only, libphonenumber-js/max)', () => {
  it('accepts an Indian mobile', () => {
    expect(isAcceptedPhoneType('+919876543210', 'IN')).toBe(true);
  });
  it('rejects an Indian landline', () => {
    expect(isAcceptedPhoneType('+914024567890', 'IN')).toBe(false);
  });
  it('accepts a UAE mobile and a US number (fixed line or mobile)', () => {
    expect(isAcceptedPhoneType('+971501234567')).toBe(true);
    expect(isAcceptedPhoneType('+12025550123', 'US')).toBe(true);
  });
  it('rejects a UAE landline, an invalid number and a non-number', () => {
    expect(isAcceptedPhoneType('+97142345678', 'AE')).toBe(false);
    expect(isAcceptedPhoneType('+91123', 'IN')).toBe(false);
    expect(isAcceptedPhoneType('hello')).toBe(false);
  });
});
