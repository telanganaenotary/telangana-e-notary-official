import { describe, expect, it } from 'vitest';
import * as t from '@/lib/timeouts';

describe('timeouts (docs/04 A9)', () => {
  it('has the documented values', () => {
    expect(t.TURNSTILE_MS).toBe(4000);
    expect(t.UPSTASH_MS).toBe(1500);
    expect(t.STAGE1_PROVIDER_MS).toBe(7000);
    expect(t.STAGE2_PROVIDER_MS).toBe(7000);
    expect(t.WA_ATTEMPT_TIMEOUT_MS).toBe(8000);
    expect(t.WA_ADMIN_ATTEMPT_TIMEOUT_MS).toBe(3200);
    expect(t.WA_RETRY_BACKOFF_MS).toBe(400);
    expect(t.STAGE2_WHATSAPP_MS).toBe(17000);
    expect(t.CLIENT_TIMEOUT_MS).toBe(20000);
    expect(t.ENQUIRY_MAX_DURATION_S).toBe(60);
  });

  it('keeps the worst-case total strictly below maxDuration', () => {
    expect(t.WORST_CASE_TOTAL_MS).toBeLessThan(t.ENQUIRY_MAX_DURATION_S * 1000);
    expect(t.WORST_CASE_TOTAL_MS).toBe(t.WORST_CASE_RESPONSE_MS + t.WORST_CASE_STAGE2_MS);
  });

  it('fits both admin WhatsApp attempts and the backoff inside the Stage 1 budget', () => {
    expect(t.WA_ADMIN_WORST_CASE_MS).toBeLessThanOrEqual(t.STAGE1_PROVIDER_MS);
  });

  it('fits both visitor WhatsApp attempts and the backoff inside the Stage 2 WhatsApp deadline', () => {
    expect(t.WA_VISITOR_WORST_CASE_MS).toBeLessThanOrEqual(t.STAGE2_WHATSAPP_MS);
  });

  it('answers the browser before its own timeout', () => {
    expect(t.WORST_CASE_RESPONSE_MS).toBeLessThan(t.CLIENT_TIMEOUT_MS);
  });

  it('lets Stage 2 finish inside the function budget even after a full-length response', () => {
    expect(t.WORST_CASE_RESPONSE_MS + t.WORST_CASE_STAGE2_MS).toBeLessThan(t.ENQUIRY_MAX_DURATION_S * 1000);
  });

  it('keeps every timeout a positive integer number of milliseconds', () => {
    for (const [name, value] of Object.entries(t)) {
      expect(Number.isInteger(value) && value > 0, name).toBe(true);
    }
  });
});
