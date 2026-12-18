import { describe, expect, it } from 'vitest';
import { buildEnquiryRecord, type EnquiryRecord } from '@/lib/domain/enquiry/record';
import { newEnquiryRef } from '@/lib/domain/enquiry/reference';
import type { DeliveryReport, EnquiryRepository } from '@/lib/ports/enquiry-repository';
import type { DeliveryOutcome } from '@/lib/ports/notification-gateway';
import { parsed } from '../unit/helpers/enquiry-fixtures';

type MakeRepo = () => EnquiryRepository | Promise<EnquiryRepository>;

const NOW = new Date('2026-12-18T05:00:00.000Z');
const at = NOW.toISOString();
const accepted: DeliveryOutcome = { state: 'accepted', providerMessageId: 'm-1', at };

function record(): EnquiryRecord {
  return buildEnquiryRecord(parsed('affidavit'), {
    ref: newEnquiryRef(NOW),
    now: NOW,
    noticeTextSha256: 'a'.repeat(64),
    turnstile: 'verified',
  });
}

const report = (): DeliveryReport => ({
  adminEmail: accepted,
  adminWhatsApp: { state: 'failed', errorCode: '131056', retryable: true, at },
  customerEmail: { state: 'skipped', reason: 'no_email', at },
  customerWhatsApp: { state: 'skipped', reason: 'disabled', at },
});

/**
 * Port contract for EnquiryRepository (docs/03 A4, docs/07 A1). Run it against every adapter.
 * `durable` is reported by the adapter and only has to be a boolean: NoOp says false, a database says true.
 */
export function describeEnquiryRepository(name: string, makeRepo: MakeRepo): void {
  describe(`EnquiryRepository contract: ${name}`, () => {
    it('create resolves ok with an id and a boolean durable flag', async () => {
      const result = await (await makeRepo()).create(record());
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(typeof result.value.id).toBe('string');
      expect(result.value.id.length).toBeGreaterThan(0);
      expect(typeof result.value.durable).toBe('boolean');
    });

    it('create is idempotent on ref: a second call succeeds and returns the same id', async () => {
      const repo = await makeRepo();
      const rec = record();
      const first = await repo.create(rec);
      const second = await repo.create(rec);
      expect(first.ok).toBe(true);
      expect(second.ok).toBe(true);
      if (first.ok && second.ok) {
        expect(second.value.id).toBe(first.value.id);
        expect(second.value.durable).toBe(first.value.durable);
      }
    });

    it('create never throws', async () => {
      const repo = await makeRepo();
      await expect(repo.create(record())).resolves.toBeDefined();
    });

    it('updateDelivery never throws, for a known and for an unknown ref', async () => {
      const repo = await makeRepo();
      const rec = record();
      await repo.create(rec);
      await expect(repo.updateDelivery(rec.ref, report())).resolves.toBeDefined();
      await expect(repo.updateDelivery(newEnquiryRef(NOW), report())).resolves.toBeDefined();
    });

    it('updateDelivery returns a Result (ok, or a typed RepoError)', async () => {
      const repo = await makeRepo();
      const rec = record();
      await repo.create(rec);
      const result = await repo.updateDelivery(rec.ref, report());
      expect(typeof result.ok).toBe('boolean');
      if (!result.ok) expect(['unavailable', 'rejected', 'timeout']).toContain(result.error.kind);
    });
  });
}
