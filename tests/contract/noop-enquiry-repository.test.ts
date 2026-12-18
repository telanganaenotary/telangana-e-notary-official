import { describe, expect, it } from 'vitest';
import { NoOpEnquiryRepository } from '@/lib/adapters/noop/noop-enquiry-repository';
import { buildEnquiryRecord } from '@/lib/domain/enquiry/record';
import { newEnquiryRef } from '@/lib/domain/enquiry/reference';
import { parsed } from '../unit/helpers/enquiry-fixtures';
import { describeEnquiryRepository } from './enquiry-repository.contract';

describeEnquiryRepository('NoOpEnquiryRepository', () => new NoOpEnquiryRepository());

describe('NoOpEnquiryRepository', () => {
  it('reports durable: false and uses the ref as the id', async () => {
    const now = new Date('2026-12-18T05:00:00.000Z');
    const record = buildEnquiryRecord(parsed('affidavit'), { ref: newEnquiryRef(now), now, noticeTextSha256: 'c'.repeat(64), turnstile: 'verified' });
    const result = await new NoOpEnquiryRepository().create(record);
    expect(result).toEqual({ ok: true, value: { id: record.ref, durable: false } });
  });
});
