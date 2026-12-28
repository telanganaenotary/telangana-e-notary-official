import { describe, expect, it } from 'vitest';
import { mapWhatsAppError, parseWhatsAppErrorCode, type WhatsAppAction } from '@/lib/adapters/meta-whatsapp/errors';

// One row per code in docs/04 A8.6.
const ROWS: readonly [code: number, action: WhatsAppAction][] = [
  [132018, 'log_param_format'],
  [132000, 'check_template'],
  [132001, 'check_template'],
  [132012, 'check_template'],
  [132015, 'template_quality'],
  [132016, 'template_quality'],
  [131026, 'none'],
  [131056, 'transient'],
  [130429, 'transient'],
  [131048, 'transient'],
  [131047, 'log_only'],
  [190, 'alert_token_invalid'],
  [10, 'alert_token_invalid'],
  [200, 'alert_token_invalid'],
  [131000, 'transient'],
  [1, 'transient'],
  [2, 'transient'],
];

describe('mapWhatsAppError', () => {
  it.each(ROWS)('code %i: action %s', (code, action) => {
    expect(mapWhatsAppError(code)).toEqual({ errorCode: `wa_${code}`, action });
  });

  it('accepts a numeric string', () => {
    expect(mapWhatsAppError('131056')).toEqual({ errorCode: 'wa_131056', action: 'transient' });
    expect(mapWhatsAppError(' 190 ')).toMatchObject({ errorCode: 'wa_190' });
  });

  it.each([[999999], [0], [-1], [131056.5], ['abc'], ['1e3'], [''], [null], [undefined], [{}], [[131056]], [Number.NaN]])(
    'maps %j to an unknown code',
    (code) => {
      expect(mapWhatsAppError(code)).toEqual({ errorCode: 'wa_unknown', action: 'log_only' });
    },
  );

  it('never returns the same errorCode for two different known codes', () => {
    expect(new Set(ROWS.map(([code]) => mapWhatsAppError(code).errorCode)).size).toBe(ROWS.length);
  });
});

describe('parseWhatsAppErrorCode', () => {
  it('returns positive integers only', () => {
    expect(parseWhatsAppErrorCode(132000)).toBe(132000);
    expect(parseWhatsAppErrorCode('190')).toBe(190);
    expect(parseWhatsAppErrorCode(0)).toBeUndefined();
    expect(parseWhatsAppErrorCode(1.5)).toBeUndefined();
    expect(parseWhatsAppErrorCode('x')).toBeUndefined();
  });
});
