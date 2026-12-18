import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dispatchEnquiry } from '@/lib/domain/enquiry/dispatch';
import { buildEnquiryRecord, type EnquiryRecord } from '@/lib/domain/enquiry/record';
import { newEnquiryRef } from '@/lib/domain/enquiry/reference';
import type { WhatsAppMessage } from '@/lib/ports/notification-gateway';
import { accepted, failedOutcome, FIXED_NOW, harness, parseLogLines, type Harness } from './helpers/fakes';
import { parsed } from './helpers/enquiry-fixtures';

let warn: ReturnType<typeof vi.spyOn>;
let error: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

const logs = () => parseLogLines([...warn.mock.calls, ...error.mock.calls]);

interface RecordOptions {
  email?: boolean;
  optIn?: boolean;
  turnstile?: EnquiryRecord['turnstile'];
  country?: string;
  nri?: boolean;
}

function makeRecord({ email = true, optIn = true, turnstile = 'verified', nri = false }: RecordOptions = {}): EnquiryRecord {
  const request = parsed('affidavit', undefined, (p) => {
    const contact = p.contact as Record<string, unknown>;
    if (email) contact.email = 'asha@example.com';
    (p.consent as Record<string, unknown>).whatsappUpdates = optIn;
    if (nri) {
      contact.phone = { country: 'AE', national: '050 123 4567' };
      contact.residency = { kind: 'abroad', country: 'AE', timeZone: 'Asia/Dubai', callbackWindowIst: '16-19' };
    }
  });
  return buildEnquiryRecord(request, { ref: newEnquiryRef(FIXED_NOW), now: FIXED_NOW, noticeTextSha256: 'f'.repeat(64), turnstile });
}

const waTemplates = (h: Harness) => h.whatsapp.sent.map((m) => m.template);

describe('Stage 1: the decision (docs/01 6)', () => {
  it('200 when both admin channels are accepted, and sends the right messages', async () => {
    const h = harness();
    const record = makeRecord();
    const result = await dispatchEnquiry(record, h.deps);

    expect(result.status).toBe(200);
    expect(result.body).toEqual({ ok: true, state: 'accepted', ref: record.ref });
    expect(h.repo.created).toEqual([record]);

    const [adminEmail] = h.email.sent;
    expect(adminEmail).toMatchObject({
      channel: 'email',
      to: ['admin@example.com'],
      bcc: ['archive@example.com'],
      template: 'admin-enquiry',
      idempotencyKey: `${record.ref}:admin-enquiry`,
    });
    const [adminWa] = h.whatsapp.sent as WhatsAppMessage[];
    expect(adminWa).toMatchObject({ toE164: '+919000000001', template: 'admin_new_enquiry_v1' });
    expect(adminWa?.params.map((p) => p.text)).toEqual([
      record.ref,
      'Affidavit',
      'Asha Rao',
      '+91 98765 43210',
      'Adilabad',
      'Call',
    ]);
  });

  it('200 when only the admin email is accepted (WhatsApp down)', async () => {
    const h = harness();
    h.whatsapp.script = () => failedOutcome('131000');
    const result = await dispatchEnquiry(makeRecord(), h.deps);
    expect(result.status).toBe(200);
    expect(result.stage1.adminWhatsApp).toMatchObject({ state: 'failed', errorCode: '131000' });
  });

  it('200 when only the admin WhatsApp is accepted (email down)', async () => {
    const h = harness();
    h.email.script = () => failedOutcome('resend_500');
    const result = await dispatchEnquiry(makeRecord(), h.deps);
    expect(result.status).toBe(200);
    expect(result.stage1.adminEmail.state).toBe('failed');
  });

  it('503 not_delivered with the summary when both admin channels fail', async () => {
    const h = harness();
    h.email.script = () => failedOutcome('resend_500');
    h.whatsapp.script = () => failedOutcome('190');
    const record = makeRecord();
    const result = await dispatchEnquiry(record, h.deps);

    expect(result.status).toBe(503);
    expect(result.body).toMatchObject({ ok: false, state: 'not_delivered', ref: record.ref, persisted: false });
    if (result.body.state === 'not_delivered') {
      expect(result.body.summary).toContain(`Reference: ${record.ref}`);
      expect(result.body.summary).toContain('Name: Asha Rao');
    }
    expect('stage2' in result).toBe(false);
  });

  it('a durable repository does not turn a 503 into a 200, but is reported as persisted', async () => {
    const h = harness();
    h.repo.createResult = async () => ({ ok: true, value: { id: 'row-1', durable: true } });
    h.email.script = () => failedOutcome('resend_500');
    h.whatsapp.script = () => failedOutcome('190');
    const result = await dispatchEnquiry(makeRecord(), h.deps);
    expect(result.status).toBe(503);
    expect(result.body).toMatchObject({ persisted: true });
  });

  it('a repository error is logged and does not block a 200', async () => {
    const h = harness();
    h.repo.createResult = async () => ({ ok: false, error: { kind: 'unavailable' } });
    const result = await dispatchEnquiry(makeRecord(), h.deps);
    expect(result.status).toBe(200);
    expect(logs()).toContainEqual(expect.objectContaining({ event: 'enquiry.repo_failed', code: 'unavailable' }));
  });

  it('a repository that rejects is treated as not persisted', async () => {
    const h = harness();
    h.repo.createResult = () => Promise.reject(new Error('boom'));
    h.email.script = () => failedOutcome('x');
    h.whatsapp.script = () => failedOutcome('y');
    const result = await dispatchEnquiry(makeRecord(), h.deps);
    expect(result.status).toBe(503);
    expect(result.body).toMatchObject({ persisted: false });
  });

  it('a gateway that rejects becomes a failed outcome, not an exception', async () => {
    const h = harness();
    h.email.script = () => Promise.reject(new Error('boom'));
    const result = await dispatchEnquiry(makeRecord(), h.deps);
    expect(result.status).toBe(200);
    expect(result.stage1.adminEmail).toMatchObject({ state: 'failed', errorCode: 'exception', retryable: false });
  });

  it('cuts off a gateway that ignores the abort signal', async () => {
    const h = harness({}, { timeouts: { stage1Ms: 20, stage2Ms: 20, retryWaitMs: 0 } });
    h.email.script = () => new Promise(() => undefined);
    const result = await dispatchEnquiry(makeRecord(), h.deps);
    expect(result.status).toBe(200);
    expect(result.stage1.adminEmail).toMatchObject({ state: 'failed', errorCode: 'timeout' });
  });

  it('does not wait for a repository that hangs', async () => {
    const h = harness({}, { timeouts: { stage1Ms: 20, stage2Ms: 20, retryWaitMs: 0 } });
    h.repo.createResult = () => new Promise(() => undefined);
    h.email.script = () => failedOutcome('x');
    h.whatsapp.script = () => failedOutcome('y');
    const result = await dispatchEnquiry(makeRecord(), h.deps);
    expect(result.status).toBe(503);
    expect(logs()).toContainEqual(expect.objectContaining({ event: 'enquiry.repo_failed', code: 'timeout' }));
  });

  it('passes an abort signal to each gateway', async () => {
    const h = harness();
    const signals: AbortSignal[] = [];
    h.email.script = (_m, signal) => {
      signals.push(signal);
      return accepted();
    };
    await dispatchEnquiry(makeRecord(), h.deps);
    expect(signals).toHaveLength(1);
    expect(signals[0]).toBeInstanceOf(AbortSignal);
  });

  it('sends no BCC when there is no archive mailbox', async () => {
    const h = harness({ archiveEmail: undefined });
    await dispatchEnquiry(makeRecord(), h.deps);
    expect(h.email.sent[0]).not.toHaveProperty('bcc');
  });

  it('skips the admin WhatsApp when it is not configured, and still answers 200 from email', async () => {
    const h = harness({ adminWhatsAppRecipient: undefined });
    const result = await dispatchEnquiry(makeRecord(), h.deps);
    expect(result.status).toBe(200);
    expect(result.stage1.adminWhatsApp).toMatchObject({ state: 'skipped', reason: 'not_configured' });
    expect(h.whatsapp.sent).toHaveLength(0);
  });

  it('describes an NRI by country in the admin WhatsApp location', async () => {
    const h = harness();
    await dispatchEnquiry(makeRecord({ nri: true }), h.deps);
    expect(h.whatsapp.sent[0]?.params[4]?.text).toBe('AE (Asia/Dubai), call back 16-19 IST');
  });
});

describe('Stage 1: admin WhatsApp daily cap (docs/04 8.4)', () => {
  it('sends up to the cap', async () => {
    const h = harness({ adminDailyCap: 2 });
    h.kv.forceIncr = 2;
    await dispatchEnquiry(makeRecord(), h.deps);
    expect(h.whatsapp.sent).toHaveLength(1);
  });

  it('skips past the cap, logs once at the first excess, and the admin email still carries the 200', async () => {
    const h = harness({ adminDailyCap: 2 });
    h.kv.forceIncr = 3;
    const first = await dispatchEnquiry(makeRecord(), h.deps);
    expect(first.status).toBe(200);
    expect(first.stage1.adminWhatsApp).toMatchObject({ state: 'skipped', reason: 'daily_cap' });
    expect(h.whatsapp.sent).toHaveLength(0);
    expect(logs().filter((l) => l.event === 'wa.admin_cap_reached')).toHaveLength(1);

    h.kv.forceIncr = 4;
    await dispatchEnquiry(makeRecord(), h.deps);
    expect(logs().filter((l) => l.event === 'wa.admin_cap_reached')).toHaveLength(1);
  });

  it('fails open when the store is down: an admin alert matters more than the cap', async () => {
    const h = harness({ adminDailyCap: 1 });
    h.kv.degradeIncr = true;
    await dispatchEnquiry(makeRecord(), h.deps);
    expect(h.whatsapp.sent).toHaveLength(1);
  });

  it('counts per IST day with a TTL', async () => {
    const h = harness();
    await dispatchEnquiry(makeRecord(), h.deps);
    expect([...h.kv.counters.keys()]).toEqual(['wa:admin:day:2026-12-18']);
    expect(h.kv.ttls.get('wa:admin:day:2026-12-18')).toBe(172_800);
  });
});

describe('Stage 2 (docs/01 5 step M)', () => {
  async function runStage2(h: Harness, record = makeRecord()) {
    const result = await dispatchEnquiry(record, h.deps);
    if (result.status !== 200) throw new Error('expected a 200');
    await result.stage2();
    return result;
  }

  it('sends the customer email and WhatsApp, then records every outcome', async () => {
    const h = harness();
    const record = makeRecord();
    await runStage2(h, record);

    const customerEmail = h.email.sent.find((m) => m.template === 'customer-ack');
    expect(customerEmail).toMatchObject({
      to: ['asha@example.com'],
      data: { ref: record.ref, firstName: 'Asha', serviceLabel: 'Affidavit' },
      idempotencyKey: `${record.ref}:customer-ack`,
    });
    expect(customerEmail).not.toHaveProperty('bcc');

    const customerWa = h.whatsapp.sent.find((m) => m.template === 'customer_enquiry_ack_v1');
    expect(customerWa).toMatchObject({ toE164: '+919876543210' });
    expect(customerWa?.params.map((p) => p.text)).toEqual(['Asha', record.ref, 'Affidavit']);

    expect(h.repo.updates).toHaveLength(1);
    const update = h.repo.updates[0];
    expect(update?.ref).toBe(record.ref);
    expect(Object.keys(update?.report ?? {}).sort()).toEqual(['adminEmail', 'adminWhatsApp', 'customerEmail', 'customerWhatsApp']);
    expect(Object.values(update?.report ?? {}).every((o) => o.state === 'accepted')).toBe(true);

    const deliveryLogs = logs().filter((l) => l.event === 'enquiry.delivery');
    expect(deliveryLogs).toHaveLength(1);
    expect(deliveryLogs[0]?.outcome).toContain('customerWhatsApp=accepted');
    expect(JSON.stringify(deliveryLogs)).not.toContain('asha@example.com');
  });

  it('skips the customer email when none was given', async () => {
    const h = harness();
    await runStage2(h, makeRecord({ email: false }));
    expect(h.email.sent.map((m) => m.template)).toEqual(['admin-enquiry']);
    expect(h.repo.updates[0]?.report.customerEmail).toMatchObject({ state: 'skipped', reason: 'no_email' });
  });

  it('keeps an outcome per channel when the customer email fails', async () => {
    const h = harness();
    h.email.script = (m) => (m.template === 'customer-ack' ? failedOutcome('resend_422') : accepted());
    await runStage2(h);
    expect(h.repo.updates[0]?.report.customerEmail).toMatchObject({ state: 'failed', errorCode: 'resend_422' });
    expect(h.repo.updates[0]?.report.customerWhatsApp.state).toBe('accepted');
  });

  describe('customer WhatsApp is skipped, with the reason (docs/04 8.4)', () => {
    const reasonFor = async (h: Harness, record = makeRecord()) => {
      await runStage2(h, record);
      const outcome = h.repo.updates[0]?.report.customerWhatsApp;
      expect(h.whatsapp.sent.map((m) => m.template)).not.toContain('customer_enquiry_ack_v1');
      return outcome;
    };

    it('kill switch off', async () => {
      const h = harness({ customerWhatsApp: { enabled: false, countries: ['IN'], dailyCap: 100 } });
      expect(await reasonFor(h)).toMatchObject({ state: 'skipped', reason: 'disabled' });
      expect(h.kv.data.size).toBe(0); // the store is not touched for a message that cannot be sent
    });
    it('no opt-in', async () => {
      expect(await reasonFor(harness(), makeRecord({ optIn: false }))).toMatchObject({ reason: 'no_opt_in' });
    });
    it('Turnstile outage', async () => {
      expect(await reasonFor(harness(), makeRecord({ turnstile: 'unverified_outage' }))).toMatchObject({ reason: 'turnstile_not_verified' });
    });
    it('country not in the allowlist', async () => {
      expect(await reasonFor(harness(), makeRecord({ nri: true }))).toMatchObject({ reason: 'country_not_allowed' });
    });
    it('not a mobile number', async () => {
      const h = harness({}, { isAcceptedPhoneType: () => false });
      expect(await reasonFor(h)).toMatchObject({ reason: 'phone_type' });
    });
    it('the customer replied STOP', async () => {
      const h = harness();
      h.kv.data.set('wa:optout:h:919876543210', '1'); // keyed like the inbound webhook: digits only
      expect(await reasonFor(h)).toMatchObject({ reason: 'opted_out' });
      expect(h.kv.counters.size).toBe(1); // only the admin counter: no customer cost counted
    });
    it('the number already got a message in the last 24 hours', async () => {
      const h = harness();
      h.kv.data.set('wa:cust:ph:h:919876543210', '1');
      expect(await reasonFor(h)).toMatchObject({ reason: 'recently_messaged' });
    });
    it('the daily customer cap is reached', async () => {
      const h = harness({ customerWhatsApp: { enabled: true, countries: ['IN'], dailyCap: 5 } });
      h.kv.forceIncr = 6;
      expect(await reasonFor(h)).toMatchObject({ reason: 'daily_cap' });
    });
    it('the store cannot confirm the caps (read fails)', async () => {
      const h = harness();
      h.kv.failGet = true;
      const result = await dispatchEnquiry(makeRecord(), h.deps);
      if (result.status !== 200) throw new Error('expected a 200');
      await result.stage2();
      expect(h.repo.updates[0]?.report.customerWhatsApp).toMatchObject({ reason: 'store_unavailable' });
    });
    it('the store cannot confirm the caps (set degraded)', async () => {
      const h = harness();
      h.kv.degradeSet = true;
      expect(await reasonFor(h)).toMatchObject({ reason: 'store_unavailable' });
    });
    it('the store cannot confirm the caps (counter degraded)', async () => {
      const h = harness();
      h.kv.degradeIncr = true;
      // The admin alert fails open on a degraded counter, so only the customer message is held back.
      await runStage2(h);
      expect(h.repo.updates[0]?.report.customerWhatsApp).toMatchObject({ reason: 'store_unavailable' });
      expect(waTemplates(h)).toEqual(['admin_new_enquiry_v1']);
    });
  });

  describe('WhatsApp retry (docs/04 8.6)', () => {
    it('retries a retryable customer failure once after the 7 s wait', async () => {
      const h = harness();
      h.whatsapp.script = (m, _s, call) =>
        m.template === 'customer_enquiry_ack_v1' && call === 2 ? failedOutcome('131056', true) : accepted(`m${call}`);
      await runStage2(h);
      expect(h.sleeps).toEqual([7000]);
      expect(h.whatsapp.sent.filter((m) => m.template === 'customer_enquiry_ack_v1')).toHaveLength(2);
      expect(h.repo.updates[0]?.report.customerWhatsApp.state).toBe('accepted');
    });

    it('gives up after one retry', async () => {
      const h = harness();
      h.whatsapp.script = (m) => (m.template === 'customer_enquiry_ack_v1' ? failedOutcome('131056', true) : accepted());
      await runStage2(h);
      expect(h.whatsapp.sent.filter((m) => m.template === 'customer_enquiry_ack_v1')).toHaveLength(2);
      expect(h.repo.updates[0]?.report.customerWhatsApp).toMatchObject({ state: 'failed', errorCode: '131056' });
    });

    it('does not retry a failure that is not retryable', async () => {
      const h = harness();
      h.whatsapp.script = (m) => (m.template === 'customer_enquiry_ack_v1' ? failedOutcome('131026', false) : accepted());
      await runStage2(h);
      expect(h.sleeps).toEqual([]);
      expect(h.whatsapp.sent.filter((m) => m.template === 'customer_enquiry_ack_v1')).toHaveLength(1);
    });

    it('retries the admin WhatsApp once when Stage 1 hit the pair rate limit', async () => {
      const h = harness();
      h.whatsapp.script = (m, _s, call) => (m.template === 'admin_new_enquiry_v1' && call === 1 ? failedOutcome('131056', true) : accepted());
      await runStage2(h, makeRecord({ optIn: false }));
      expect(waTemplates(h)).toEqual(['admin_new_enquiry_v1', 'admin_new_enquiry_v1']);
      expect(h.sleeps).toEqual([7000]);
      expect(h.repo.updates[0]?.report.adminWhatsApp.state).toBe('accepted');
    });

    it('does not retry the admin WhatsApp when it is not configured', async () => {
      const h = harness({ adminWhatsAppRecipient: undefined });
      await runStage2(h, makeRecord({ optIn: false }));
      expect(h.sleeps).toEqual([]);
      expect(h.repo.updates[0]?.report.adminWhatsApp).toMatchObject({ state: 'skipped', reason: 'not_configured' });
    });

    it('uses the real retry wait from timeouts.ts by default', async () => {
      const h = harness({}, { timeouts: { stage1Ms: 7000, stage2Ms: 7000, retryWaitMs: 5 }, sleep: undefined });
      h.whatsapp.script = (m, _s, call) => (m.template === 'customer_enquiry_ack_v1' && call === 2 ? failedOutcome('130429', true) : accepted());
      await runStage2(h);
      expect(h.whatsapp.sent.filter((m) => m.template === 'customer_enquiry_ack_v1')).toHaveLength(2);
    });
  });

  describe('never rejects', () => {
    it('survives a repository that reports an error from updateDelivery', async () => {
      const h = harness();
      h.repo.updateResult = async () => ({ ok: false, error: { kind: 'timeout' } });
      await expect(runStage2(h)).resolves.toBeDefined();
      expect(logs()).toContainEqual(expect.objectContaining({ event: 'enquiry.repo_failed', kind: 'updateDelivery' }));
    });

    it('survives a repository whose updateDelivery rejects', async () => {
      const h = harness();
      h.repo.updateResult = () => Promise.reject(new Error('boom'));
      await expect(runStage2(h)).resolves.toBeDefined();
    });

    it('survives an exception thrown synchronously, and logs it', async () => {
      const h = harness();
      h.repo.updateDelivery = () => {
        throw new Error('boom');
      };
      await expect(runStage2(h)).resolves.toBeDefined();
      expect(logs()).toContainEqual(expect.objectContaining({ event: 'enquiry.delivery', state: 'stage2_error' }));
    });

    it('turns a rejecting customer gateway into a failed outcome', async () => {
      const h = harness();
      h.email.script = (m) => (m.template === 'customer-ack' ? Promise.reject(new Error('boom')) : accepted());
      h.whatsapp.script = (m) => (m.template === 'customer_enquiry_ack_v1' ? Promise.reject(new Error('boom')) : accepted());
      await runStage2(h);
      expect(h.repo.updates[0]?.report.customerEmail).toMatchObject({ state: 'failed', errorCode: 'exception' });
      expect(h.repo.updates[0]?.report.customerWhatsApp).toMatchObject({ state: 'failed', errorCode: 'exception' });
    });
  });
});
