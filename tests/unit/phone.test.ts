import { describe, expect, it } from 'vitest';
import { formatInternational, normalisePhone, toMetaTo } from '@/lib/phone';
import type { CountryCode } from '@/data/geo/countries';

function e164(country: CountryCode, national: string): string | undefined {
  const r = normalisePhone({ country, national });
  return r.ok ? r.value.e164 : undefined;
}

describe('normalisePhone: India (docs/04 A8.7)', () => {
  it.each(['9876543210', '098765 43210', '+91 98765-43210', '+919876543210', '98765 43210', '98765-43210', ' 9876543210 '])(
    'accepts %j',
    (input) => {
      expect(e164('IN', input)).toBe('+919876543210');
    },
  );

  it('reports isMobile true and the country', () => {
    const r = normalisePhone({ country: 'IN', national: '9876543210' });
    expect(r.ok && r.value).toMatchObject({ country: 'IN', isMobile: true });
  });

  it.each(['', '   ', '12345', '987654321', '98765432101', '1234567890', '5876543210', 'abcdefghij', '+91 12345', '98765 4321x'])(
    'rejects %j',
    (input) => {
      const r = normalisePhone({ country: 'IN', national: input });
      expect(r).toEqual({ ok: false, error: 'errors.phone.invalid' });
    },
  );

  it('rejects input longer than 20 characters', () => {
    expect(normalisePhone({ country: 'IN', national: '9'.repeat(21) }).ok).toBe(false);
  });

  it('rejects a landline-style Indian number (mobile is required)', () => {
    expect(normalisePhone({ country: 'IN', national: '040 2345 6789' }).ok).toBe(false);
  });
});

describe('normalisePhone: other countries', () => {
  it('accepts a UAE mobile typed with a trunk 0', () => {
    expect(e164('AE', '050 123 4567')).toBe('+971501234567');
  });

  it('accepts a US number in common formats', () => {
    expect(e164('US', '(213) 373-4253')).toBe('+12133734253');
    expect(e164('US', '213-373-4253')).toBe('+12133734253');
    expect(e164('US', '+1 213 373 4253')).toBe('+12133734253');
  });

  it('accepts a UK mobile typed with a trunk 0', () => {
    expect(e164('GB', '07400 123456')).toBe('+447400123456');
    expect(e164('GB', '+44 7400 123456')).toBe('+447400123456');
  });

  it('reports isMobile as null where the min metadata cannot tell', () => {
    const r = normalisePhone({ country: 'GB', national: '07400 123456' });
    expect(r.ok && r.value.isMobile).toBeNull();
  });

  it.each([
    ['AE', '12'],
    ['US', '123'],
    ['GB', '0000'],
    ['AE', 'not a number'],
  ] as const)('rejects %s %j', (country, national) => {
    expect(normalisePhone({ country, national }).ok).toBe(false);
  });
});

describe('a pasted +<code> wins over the selected country', () => {
  it('switches India to the UAE', () => {
    const r = normalisePhone({ country: 'IN', national: '+971 50 123 4567' });
    expect(r.ok && r.value).toMatchObject({ e164: '+971501234567', country: 'AE' });
  });

  it('switches the UAE to India', () => {
    const r = normalisePhone({ country: 'AE', national: '+91 98765 43210' });
    expect(r.ok && r.value).toMatchObject({ e164: '+919876543210', country: 'IN', isMobile: true });
  });

  it('switches the US to the UK', () => {
    const r = normalisePhone({ country: 'US', national: '+44 7400 123456' });
    expect(r.ok && r.value).toMatchObject({ e164: '+447400123456', country: 'GB' });
  });

  it('still applies the India mobile rule to a pasted +91 number', () => {
    expect(normalisePhone({ country: 'AE', national: '+91 12345 67890' }).ok).toBe(false);
  });
});

describe('formatting', () => {
  it('formats internationally', () => {
    expect(formatInternational('+919876543210')).toBe('+91 98765 43210');
    expect(formatInternational('+971501234567')).toBe('+971 50 123 4567');
  });

  it('returns the input when it cannot be parsed', () => {
    expect(formatInternational('nonsense')).toBe('nonsense');
  });

  it('gives Meta the E.164 digits without the plus', () => {
    expect(toMetaTo('+919876543210')).toBe('919876543210');
    expect(toMetaTo('919876543210')).toBe('919876543210');
  });
});
