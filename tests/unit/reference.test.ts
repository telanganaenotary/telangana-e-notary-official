import { describe, expect, it, vi } from 'vitest';
import { isEnquiryRef, newEnquiryRef } from '@/lib/domain/enquiry/reference';

describe('newEnquiryRef', () => {
  it('has the form TEN-YYMMDD-XXXXX with Crockford base32', () => {
    for (let i = 0; i < 200; i++) {
      expect(newEnquiryRef()).toMatch(/^TEN-\d{6}-[0-9A-HJKMNP-TV-Z]{5}$/);
    }
  });

  it('uses the IST calendar date (UTC+05:30)', () => {
    // 2026-12-17 19:00 UTC is 2026-12-18 00:30 in India.
    expect(newEnquiryRef(new Date('2026-12-17T19:00:00Z'))).toMatch(/^TEN-261218-/);
    // 2026-12-17 18:29 UTC is still 23:59 on the 17th in India.
    expect(newEnquiryRef(new Date('2026-12-17T18:29:00Z'))).toMatch(/^TEN-261217-/);
  });

  it('handles year and month rollover in IST', () => {
    expect(newEnquiryRef(new Date('2026-12-31T18:30:00Z'))).toMatch(/^TEN-270101-/);
    expect(newEnquiryRef(new Date('2028-02-28T18:30:00Z'))).toMatch(/^TEN-280229-/); // 2028 is a leap year
  });

  it('never uses the letters I, L, O or U in the suffix', () => {
    for (let i = 0; i < 500; i++) {
      expect(newEnquiryRef().slice(-5)).not.toMatch(/[ILOU]/);
    }
  });

  it('maps random bytes to Crockford characters using the low 5 bits', () => {
    const spy = vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation(((array: Uint8Array) => {
      array.set([0, 1, 31, 32, 255]);
      return array;
    }) as typeof globalThis.crypto.getRandomValues);
    expect(newEnquiryRef(new Date('2026-12-18T05:00:00Z'))).toBe('TEN-261218-01Z0Z');
    spy.mockRestore();
  });

  it('draws fresh randomness on every call', () => {
    const spy = vi.spyOn(globalThis.crypto, 'getRandomValues');
    newEnquiryRef();
    newEnquiryRef();
    expect(spy).toHaveBeenCalledTimes(2);
    spy.mockRestore();
  });
  it('uses every one of the 32 characters over many draws (no bias holes)', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) for (const ch of newEnquiryRef().slice(-5)) seen.add(ch);
    expect(seen.size).toBe(32);
  });

  it('produces values accepted by isEnquiryRef', () => {
    expect(isEnquiryRef(newEnquiryRef())).toBe(true);
  });
});

describe('isEnquiryRef', () => {
  it.each(['TEN-261218-ABCDE', 'TEN-270101-0123Z', 'TEN-261231-7MNPQ'])('accepts %j', (value) => {
    expect(isEnquiryRef(value)).toBe(true);
  });

  it.each([
    'TEN-261218-ABCD', // too short
    'TEN-261218-ABCDEF', // too long
    'TEN-261218-ABCDI', // I is not Crockford
    'TEN-261218-abcde', // lower case
    'TEN-261318-ABCDE', // month 13
    'TEN-261200-ABCDE', // month 00
    'TEN-261232-ABCDE', // day 32
    'TEN-261200-ABCDE',
    'TEN-26121-ABCDE',
    'XEN-261218-ABCDE',
    ' TEN-261218-ABCDE',
    'TEN-261218-ABCDE\n',
    '',
  ])('rejects %j', (value) => {
    expect(isEnquiryRef(value)).toBe(false);
  });

  it('rejects non-strings', () => {
    expect(isEnquiryRef(undefined)).toBe(false);
    expect(isEnquiryRef(null)).toBe(false);
    expect(isEnquiryRef(12345)).toBe(false);
    expect(isEnquiryRef({})).toBe(false);
  });
});
