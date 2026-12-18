import { describe, expect, it } from 'vitest';
import {
  CORE_SERVICES_TAG,
  RevalidatePayload,
  coreServiceTag,
  isStaleSignature,
  signatureTimestampMs,
} from '@/lib/domain/services/revalidate-payload';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';

describe('RevalidatePayload', () => {
  it.each(SERVICE_KEYS)('accepts %s', (key) => {
    expect(RevalidatePayload.safeParse({ _id: `coreService-${key}`, _type: 'coreService', key }).success).toBe(true);
  });

  it.each([
    { _id: 'x', _type: 'enquiry', key: 'affidavit' },
    { _id: 'x', _type: 'coreService', key: 'nope' },
    { _id: 'x', _type: 'coreService' },
    { _type: 'coreService', key: 'affidavit' },
    { _id: '', _type: 'coreService', key: 'affidavit' },
    null,
    'text',
  ])('rejects %j', (body) => {
    expect(RevalidatePayload.safeParse(body).success).toBe(false);
  });
});

describe('tags', () => {
  it('uses the documented tag names', () => {
    expect(CORE_SERVICES_TAG).toBe('core-services');
    expect(coreServiceTag('affidavit')).toBe('core-service:affidavit');
  });
});

describe('signature timestamp', () => {
  const now = 1_800_000_000_000;

  it('reads t= in milliseconds or seconds', () => {
    expect(signatureTimestampMs(`t=${now},v1=abc`)).toBe(now);
    expect(signatureTimestampMs(`t=${now / 1000},v1=abc`)).toBe(now);
  });

  it.each([null, '', 'v1=abc', 't=abc,v1=x', 'xt=5,v1=y'])('returns null for %j', (header) => {
    expect(signatureTimestampMs(header)).toBeNull();
  });

  it('accepts a signature within 300 s either side', () => {
    expect(isStaleSignature(`t=${now - 299_000},v1=a`, now)).toBe(false);
    expect(isStaleSignature(`t=${now + 299_000},v1=a`, now)).toBe(false);
  });

  it('rejects older than 300 s, future-dated and missing timestamps', () => {
    expect(isStaleSignature(`t=${now - 301_000},v1=a`, now)).toBe(true);
    expect(isStaleSignature(`t=${now + 301_000},v1=a`, now)).toBe(true);
    expect(isStaleSignature(null, now)).toBe(true);
    expect(isStaleSignature('v1=a', now)).toBe(true);
  });
});
