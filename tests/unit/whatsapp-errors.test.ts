import { describe, expect, it } from 'vitest';
import { mapWhatsAppError, type WhatsAppAction } from '@/lib/adapters/meta-whatsapp/errors';

// One row per code in docs/04 A8.6.
const ROWS: readonly [code: number, retryable: boolean, action: WhatsAppAction][] = [
  [132018, false, 'log_param_format'],
  [132000, false, 'check_template'],
  [132001, false, 'check_template'],
  [132012, false, 'check_template'],
  [132015, false, 'disable_customer_24h'],
  [132016, false, 'disable_customer_24h'],
  [131026, false, 'none'],
  [131056, true, 'retry_once'],
  [130429, true, 'retry_once'],
  [131048, true, 'retry_once'],
  [131047, false, 'log_only'],
  [190, false, 'alert_token_invalid'],
  [10, false, 'alert_token_invalid'],
  [200, false, 'alert_token_invalid'],
  [131000, true, 'retry_once'],
  [1, true, 'retry_once'],
  [2, true, 'retry_once'],
];

describe('mapWhatsAppError', () => {
  it.each(ROWS)('code %i: retryable %s, action %s', (code, retryable, action) => {
    expect(mapWhatsAppError(code)).toEqual({ errorCode: `wa_${code}`, retryable, action });
  });

  it('accepts a numeric string', () => {
    expect(mapWhatsAppError('131056')).toEqual({ errorCode: 'wa_131056', retryable: true, action: 'retry_once' });
    expect(mapWhatsAppError(' 190 ')).toMatchObject({ errorCode: 'wa_190' });
  });

  it.each([[999999], [0], [-1], [131056.5], ['abc'], ['1e3'], [''], [null], [undefined], [{}], [[131056]], [Number.NaN]])(
    'maps %j to a permanent, non-retryable failure',
    (code) => {
      expect(mapWhatsAppError(code)).toEqual({ errorCode: 'wa_unknown', retryable: false, action: 'log_only' });
    },
  );

  it('retries only the temporary and rate-limit codes', () => {
    const retryable = ROWS.filter(([, r]) => r).map(([code]) => code);
    expect(retryable).toEqual([131056, 130429, 131048, 131000, 1, 2]);
  });

  it('never returns the same errorCode for two different known codes', () => {
    expect(new Set(ROWS.map(([code]) => mapWhatsAppError(code).errorCode)).size).toBe(ROWS.length);
  });
});
