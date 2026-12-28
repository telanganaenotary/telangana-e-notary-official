import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOG_FIELD_KEYS, MAX_LOG_VALUE_LENGTH, logger, sanitizeLogFields } from '@/lib/logger';

describe('logger.event', () => {
  let warn: ReturnType<typeof vi.spyOn>;
  let error: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  const lastLine = (spy: ReturnType<typeof vi.spyOn>): Record<string, unknown> =>
    JSON.parse(String(spy.mock.calls.at(-1)?.[0])) as Record<string, unknown>;

  it('allowlists exactly the documented keys', () => {
    expect([...LOG_FIELD_KEYS]).toEqual([
      'ref', 'service', 'state', 'channel', 'outcome', 'code', 'reason', 'ms', 'degraded', 'attempt', 'tag', 'kind', 'traceId', 'msgHash',
    ]);
  });

  it('drops keys that are not allowlisted', () => {
    const fields: Record<string, unknown> = { ref: 'TEN-261217-ABCDE', name: 'Asha', email: 'a@b.in', ms: 12 };
    logger.event('enquiry.outcome', fields as never);
    expect(lastLine(warn)).toEqual({ event: 'enquiry.outcome', ref: 'TEN-261217-ABCDE', ms: 12 });
  });

  it('redacts phone-number patterns in several formats', () => {
    const values = ['+91 98765 43210', '9876543210', '+919876543210', '(040) 2345-6789', 'call 98765-43210 now'];
    for (const v of values) {
      const out = sanitizeLogFields({ reason: v });
      expect(String(out.reason)).toContain('[redacted]');
      expect(String(out.reason)).not.toMatch(/\d{5}/);
    }
  });

  it('redacts a phone-like number value and keeps small numbers', () => {
    expect(sanitizeLogFields({ ms: 9876543210 }).ms).toBe('[redacted]');
    expect(sanitizeLogFields({ ms: 1234, attempt: 2 })).toEqual({ ms: 1234, attempt: 2 });
  });

  it('does not redact refs, dates or short numbers', () => {
    expect(sanitizeLogFields({ ref: 'TEN-261217-AB12C', code: '131056' })).toEqual({ ref: 'TEN-261217-AB12C', code: '131056' });
  });

  it('keeps a valid reference whose suffix starts with digits (TEN-261218-634TW)', () => {
    expect(sanitizeLogFields({ ref: 'TEN-261218-634TW' })).toEqual({ ref: 'TEN-261218-634TW' });
    expect(sanitizeLogFields({ reason: 'failed TEN-261218-634TW twice' })).toEqual({ reason: 'failed TEN-261218-634TW twice' });
    logger.event('enquiry.outcome', { ref: 'TEN-261218-634TW' });
    expect(lastLine(warn).ref).toBe('TEN-261218-634TW');
  });

  it('still redacts phone numbers next to a reference and in invalid references', () => {
    const near = String(sanitizeLogFields({ reason: 'TEN-261218-634TW from 9876543210' }).reason);
    expect(near).toBe('TEN-261218-634TW from [redacted]');
    expect(String(sanitizeLogFields({ reason: '9876543210 TEN-261218-634TW' }).reason)).toBe('[redacted] TEN-261218-634TW');
    // a reference glued to digits has no boundary, so it is treated as untrusted and redacted
    expect(String(sanitizeLogFields({ reason: '9876543210TEN-261218-634TW' }).reason)).not.toMatch(/\d{6}/);
    // month 13 is not a valid reference, so the phone redactor applies
    expect(String(sanitizeLogFields({ ref: 'TEN-261318-634TW' }).ref)).toContain('[redacted]');
    // a phone number disguised as a reference suffix is still too short to matter, but a long one is redacted
    expect(String(sanitizeLogFields({ ref: 'TEN-261218-9876543210' }).ref)).toContain('[redacted]');
  });

  it('caps long strings', () => {
    const out = sanitizeLogFields({ reason: 'x'.repeat(5000) });
    expect(String(out.reason).length).toBeLessThanOrEqual(MAX_LOG_VALUE_LENGTH + 3);
  });

  it('drops objects, arrays and non-finite numbers, keeps booleans and null', () => {
    const out = sanitizeLogFields({ state: { a: 1 }, tag: ['x'], ms: Number.NaN, degraded: true, kind: null });
    expect(out).toEqual({ degraded: true, kind: null });
  });

  it('writes warn by default and error on request, never console.log', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    logger.event('a.warn', { kind: 'x' });
    logger.event('a.error', { kind: 'y' }, 'error');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledTimes(1);
    expect(log).not.toHaveBeenCalled();
  });

  it('redacts a phone number in the event name', () => {
    logger.event('x 9876543210', {});
    expect(String(lastLine(warn).event)).toBe('x [redacted]');
  });
});
