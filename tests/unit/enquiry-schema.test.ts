import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PRIVACY_POLICY_VERSION } from '@/content/en/legal/versions';
import { ALL_CATALOGUE_ITEMS } from '@/data/catalogue';
import type { CatalogueKind } from '@/data/catalogue/types';
import { MEESEVA_DEPARTMENTS } from '@/data/meeseva/departments';
import { DENOMINATION_IDS } from '@/data/stamp/denominations';
import { isErrorKey } from '@/lib/domain/enquiry/error-keys';
import { newEnquiryRef } from '@/lib/domain/enquiry/reference';
import {
  COLLECTION_METHODS,
  EnquiryRequest,
  EnquiryResponse,
  isWorkingDayWithin60DaysIST,
  type EnquiryRequestInput,
} from '@/lib/domain/enquiry/schema';
import { SERVICE_KEYS, type ServiceKey } from '@/lib/domain/services/keys';

// Friday 18 Dec 2026, 10:30 in India.
const NOW = new Date('2026-12-18T05:00:00Z');
beforeAll(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterAll(() => vi.useRealTimers());

type Json = Record<string, unknown>;

/** Calendar date `days` ahead of NOW on the IST calendar, as YYYY-MM-DD. */
function istDate(days: number): string {
  const ist = new Date(NOW.getTime() + 330 * 60_000 + days * 86_400_000);
  return ist.toISOString().slice(0, 10);
}

function firstOfKind(kind: CatalogueKind): string {
  const item = ALL_CATALOGUE_ITEMS.find((i) => i.kind === kind);
  if (!item) throw new Error(`no catalogue item of kind ${kind}`);
  return item.id;
}

const envelope = (): Json => ({
  contact: {
    fullName: 'Asha Rao',
    phone: { country: 'IN', national: '098765 43210' },
    preferredContact: 'call',
    preferredLanguage: 'te',
    residency: { kind: 'india', district: 'komaram-bheem-asifabad' },
  },
  consent: { privacyNotice: true, whatsappUpdates: false, policyVersion: PRIVACY_POLICY_VERSION },
  meta: {
    idempotencyKey: '3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f',
    turnstileToken: 'turnstile-token-value',
    hp: '',
    elapsedMs: 6000,
    sourcePath: '/services/affidavit',
  },
});

const meeseva = (() => {
  const department = MEESEVA_DEPARTMENTS.find((d) => d.services.some((s) => s.checklist.length >= 2));
  const service = department?.services.find((s) => s.checklist.length >= 2);
  if (!department || !service) throw new Error('no MeeSeva service with 2+ checklist items');
  return { department, service };
})();

const address = () => ({
  line1: '12-3-45 Main Road',
  villageTown: 'Sirpur Kagaznagar',
  district: 'Komaram Bheem Asifabad',
  state: 'telangana',
  pin: '504296',
});

const eBondDetails = (): Json => ({
  purchaseFor: { kind: 'self' },
  applicant: { gender: 'female', relation: 'wife_of', relativeName: 'Ravi Rao', address: address() },
  stamp: {
    category: 'non-judicial',
    denomination: { kind: 'preset', id: 'inr-100' },
    quantity: 2,
    documentType: { label: 'Rental agreement' },
    purpose: 'Rental agreement for a shop in Sirpur Kagaznagar',
    placeOfUse: { state: 'telangana', district: 'Komaram Bheem Asifabad' },
  },
  collection: 'in_person_office',
  declarationAccepted: true,
});

const DETAILS: Record<ServiceKey, () => Json> = {
  'e-bond-paper': eBondDetails,
  'notarise-now': () => ({
    documentKind: 'affidavit',
    documentStatus: 'ready_printed',
    signatories: 2,
    preferredDate: istDate(1), // Saturday 19 Dec
    preferredSlot: '10-12',
  }),
  'document-drafting': () => ({
    catalogueItemId: firstOfKind('deed'),
    partiesCount: 2,
    involvesImmovableProperty: false,
    briefFacts: 'Gift of a vehicle between two family members.',
    needs: { stampPaper: true, notarisation: false, registrationGuidance: false },
  }),
  affidavit: () => ({
    catalogueItemId: firstOfKind('affidavit'),
    receivingAuthority: 'Passport Seva Kendra',
    purpose: 'Name correction on an application form',
    deponentIsApplicant: true,
    executionPlace: 'office_india',
    needStampPaper: true,
  }),
  'meeseva-application': () => ({
    departmentId: meeseva.department.id,
    serviceId: meeseva.service.id,
    checklist: Object.fromEntries(meeseva.service.checklist.map((item, i) => [item.id, i % 2 === 0 ? 'have' : 'need_help'])),
    preferredVisit: 'visit_office',
  }),
  'legal-suggestion': () => ({
    bciAcknowledged: true,
    issueArea: 'tenancy_rent',
    briefFacts: 'The landlord has asked me to vacate without a written notice.',
    urgency: 'within_week',
    consultationMode: 'phone',
  }),
  'hire-an-advocate': () => ({
    bciAcknowledged: true,
    practiceArea: 'property_land',
    matterStage: 'pre_litigation',
    forum: 'district_court',
    briefFacts: 'A boundary dispute with a neighbour over a plot in the village.',
    consultationMode: 'in_person',
    languages: ['te', 'en'],
  }),
  'advocate-notice': () => ({
    bciAcknowledged: true,
    advocateReviewAcknowledged: true,
    notice: {
      kind: 'legal_notice',
      topic: 'cheque_dishonour',
      recipientType: 'individual',
      recipientCity: 'Mancherial',
      bankReturnMemoDate: istDate(-10),
      amountInr: 150000,
      briefFacts: 'A cheque given for a loan was returned unpaid by the bank.',
    },
  }),
  'pan-card': () => ({
    requestType: 'new_pan',
    applicantType: 'individual',
  }),
};

const payload = (service: ServiceKey, details: Json = DETAILS[service]()): Json => ({ service, ...envelope(), details });

function parse(value: unknown) {
  return EnquiryRequest.safeParse(value);
}

function messages(value: unknown): string[] {
  const result = parse(value);
  return result.success ? [] : result.error.issues.map((i) => i.message);
}

function issuePaths(value: unknown): string[] {
  const result = parse(value);
  return result.success ? [] : result.error.issues.map((i) => i.path.join('.'));
}

function withDetails(service: ServiceKey, patch: Json): Json {
  return payload(service, { ...DETAILS[service](), ...patch });
}

describe('EnquiryRequest: happy path for each service', () => {
  it('covers exactly the 9 service keys', () => {
    expect(EnquiryRequest.options.map((o) => o.shape.service.value).sort()).toEqual([...SERVICE_KEYS].sort());
  });

  it.each(SERVICE_KEYS)('%s accepts a valid request', (service) => {
    const result = parse(payload(service));
    expect(result.success, JSON.stringify(result.error?.issues)).toBe(true);
  });

  it('normalises the phone to E.164 and sanitises text', () => {
    const base = payload('affidavit');
    (base.contact as Json).fullName = '  Asha\u200B   Rao\t';
    const result = parse(base);
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.contact.phone).toEqual({ e164: '+919876543210', country: 'IN', isMobile: true });
    expect(result.data.contact.fullName).toBe('Asha Rao');
  });

  it('accepts a request from abroad with a valid time zone', () => {
    const base = payload('affidavit');
    base.contact = {
      ...(base.contact as Json),
      phone: { country: 'AE', national: '050 123 4567' },
      residency: { kind: 'abroad', country: 'AE', timeZone: 'Asia/Dubai', callbackWindowIst: '16-19' },
    };
    expect(parse(base).success).toBe(true);
  });

  it('accepts optional fields: email, utm, mandal', () => {
    const base = payload('e-bond-paper');
    (base.contact as Json).email = 'asha@example.com';
    (base.meta as Json).utm = { source: 'google', medium: 'cpc', campaign: 'winter' };
    const details = base.details as Json;
    ((details.applicant as Json).address as Json).mandal = 'Kagaznagar';
    expect(parse(base).success).toBe(true);
  });

  it('accepts every e-bond delivery option, with doorstep delivery listed first', () => {
    expect(COLLECTION_METHODS).toEqual(['courier_speed_post', 'in_person_office', 'authorised_person']);
    for (const collection of COLLECTION_METHODS) {
      const base = payload('e-bond-paper');
      (base.details as Json).collection = collection;
      const result = parse(base);
      expect(result.success, collection).toBe(true);
      if (result.success && result.data.service === 'e-bond-paper') expect(result.data.details.collection).toBe(collection);
    }
  });

  it('rejects an unknown e-bond delivery option', () => {
    expect(messages(withDetails('e-bond-paper', { collection: 'drone' }))).toEqual(['errors.field.invalid']);
    expect(issuePaths(withDetails('e-bond-paper', { collection: 'drone' }))).toEqual(['details.collection']);
  });
});

describe('EnquiryRequest: rejection', () => {
  it('rejects an unknown or missing service', () => {
    expect(parse({ ...payload('affidavit'), service: 'nope' }).success).toBe(false);
    const { service: _service, ...rest } = payload('affidavit');
    void _service;
    expect(parse(rest).success).toBe(false);
    expect(parse(null).success).toBe(false);
    expect(parse('text').success).toBe(false);
  });

  it('reports a missing field as required and a wrong value as invalid', () => {
    const { receivingAuthority: _r, ...missing } = DETAILS.affidavit();
    void _r;
    expect(messages(payload('affidavit', missing))).toEqual(['errors.field.required']);
    expect(issuePaths(payload('affidavit', missing))).toEqual(['details.receivingAuthority']);
    expect(messages(withDetails('affidavit', { receivingAuthority: 42 }))).toEqual(['errors.field.invalid']);
    const { details: _d, ...noDetails } = payload('affidavit');
    void _d;
    expect(messages(noDetails)).toEqual(['errors.field.required']);
    const { contact: _c, ...noContact } = payload('affidavit');
    void _c;
    expect(messages(noContact)).toEqual(['errors.field.required']);
  });
  it('rejects details that belong to another service', () => {
    expect(parse(payload('affidavit', DETAILS['legal-suggestion']())).success).toBe(false);
    expect(parse(payload('e-bond-paper', DETAILS['notarise-now']())).success).toBe(false);
  });

  it.each(SERVICE_KEYS)('%s rejects empty details', (service) => {
    expect(parse(payload(service, {})).success).toBe(false);
  });

  it('rejects a bad contact', () => {
    const cases: [string, (c: Json) => void, string][] = [
      ['name with digits', (c) => (c.fullName = 'Asha 2'), 'errors.name.invalid'],
      ['name that is a URL', (c) => (c.fullName = 'www.spam.com'), 'errors.name.invalid'],
      ['name too short', (c) => (c.fullName = 'A'), 'errors.text.tooShort'],
      ['invalid phone', (c) => (c.phone = { country: 'IN', national: '12345' }), 'errors.phone.invalid'],
      ['unknown phone country', (c) => (c.phone = { country: 'XX', national: '9876543210' }), 'errors.field.invalid'],
      ['bad email', (c) => (c.email = 'not-an-email'), 'errors.email.invalid'],
      ['email preference without an email', (c) => (c.preferredContact = 'email'), 'errors.email.requiredForPreference'],
      ['unknown district', (c) => (c.residency = { kind: 'india', district: 'atlantis' }), 'errors.field.invalid'],
      [
        'abroad with a bad time zone',
        (c) => (c.residency = { kind: 'abroad', country: 'AE', timeZone: 'Mars/Base', callbackWindowIst: '07-10' }),
        'errors.field.invalid',
      ],
    ];
    for (const [label, mutate, key] of cases) {
      const base = payload('affidavit');
      mutate(base.contact as Json);
      expect(messages(base), label).toContain(key);
    }
  });

  it('requires the privacy notice and the current policy version', () => {
    const noConsent = payload('affidavit');
    (noConsent.consent as Json).privacyNotice = false;
    expect(messages(noConsent)).toContain('errors.consent.required');

    const stale = payload('affidavit');
    (stale.consent as Json).policyVersion = '1999-01-01';
    expect(messages(stale)).toContain('errors.policy.outdated');
  });

  it('rejects bad submission metadata, including a filled honeypot', () => {
    const cases: [string, (m: Json) => void][] = [
      ['honeypot', (m) => (m.hp = 'http://spam.example')],
      ['idempotency key', (m) => (m.idempotencyKey = 'not-a-uuid')],
      ['short token', (m) => (m.turnstileToken = 'short')],
      ['negative elapsed', (m) => (m.elapsedMs = -1)],
      ['fractional elapsed', (m) => (m.elapsedMs = 1.5)],
      ['absolute URL as source path', (m) => (m.sourcePath = 'https://evil.example/')],
      ['upper-case path', (m) => (m.sourcePath = '/Services')],
    ];
    for (const [label, mutate] of cases) {
      const base = payload('affidavit');
      mutate(base.meta as Json);
      expect(messages(base), label).toContain('errors.submission.invalid');
    }
  });

  it('screens free text for Aadhaar-like and PAN-like values in every Text field', () => {
    const aadhaarLike = 'my number is 2345 6789 0123';
    const panLike = 'ABCPE1234F';
    expect(messages(withDetails('affidavit', { purpose: aadhaarLike }))).toContain('errors.text.governmentId');
    expect(messages(withDetails('affidavit', { receivingAuthority: panLike }))).toContain('errors.text.governmentId');
    expect(messages(withDetails('legal-suggestion', { briefFacts: `${aadhaarLike} for the file` }))).toContain('errors.text.governmentId');
    const base = payload('affidavit');
    (base.meta as Json).utm = { source: panLike };
    expect(messages(base)).toContain('errors.text.governmentId');
  });
});

describe('unknown keys are rejected', () => {
  it('at the top level, in the envelope and in details', () => {
    const top = { ...payload('affidavit'), extra: 1 };
    expect(messages(top)).toEqual(['errors.field.unknown']);

    const contact = payload('affidavit');
    (contact.contact as Json).nickname = 'x';
    expect(messages(contact)).toEqual(['errors.field.unknown']);

    const meta = payload('affidavit');
    (meta.meta as Json).debug = true;
    expect(messages(meta)).toEqual(['errors.field.unknown']);

    expect(messages(withDetails('affidavit', { extra: 'x' }))).toEqual(['errors.field.unknown']);
  });

  it('inside nested objects and union members', () => {
    const nested = eBondDetails();
    (nested.purchaseFor as Json).extra = 1;
    expect(messages(payload('e-bond-paper', nested))).toEqual(['errors.field.unknown']);

    const denom = eBondDetails();
    ((denom.stamp as Json).denomination as Json).extra = 1;
    expect(messages(payload('e-bond-paper', denom))).toEqual(['errors.field.unknown']);

    const notice = DETAILS['advocate-notice']();
    (notice.notice as Json).extra = 1;
    expect(messages(payload('advocate-notice', notice))).toEqual(['errors.field.unknown']);
  });

  it('does not accept an Aadhaar or PAN field even if a client sends one', () => {
    expect(messages(withDetails('affidavit', { idNumber: '2345 6789 0123' }))).toEqual(['errors.field.unknown']);
  });
});

describe('every validation message is an ErrorKey', () => {
  const MUTATIONS: unknown[] = [null, 12345, -1, true, '~', '', '\u0000', {}, [], ['x'], 1.5, 'x'.repeat(5000)];
  const REMOVE = Symbol('remove');

  type Path = (string | number)[];
  function paths(value: unknown, path: Path = []): Path[] {
    if (Array.isArray(value)) return [path, ...value.flatMap((v, i) => paths(v, [...path, i]))];
    if (value !== null && typeof value === 'object') {
      return [path, ...Object.entries(value).flatMap(([k, v]) => paths(v, [...path, k]))];
    }
    return [path];
  }
  function apply(root: unknown, path: Path, replacement: unknown): unknown {
    const copy = structuredClone(root) as Json;
    if (path.length === 0) return replacement === REMOVE ? undefined : replacement;
    let cursor = copy as unknown as Record<string | number, unknown>;
    for (const step of path.slice(0, -1)) cursor = cursor[step] as Record<string | number, unknown>;
    const last = path[path.length - 1] as string | number;
    if (replacement === REMOVE) {
      if (Array.isArray(cursor)) cursor.splice(Number(last), 1);
      else delete cursor[last];
    } else {
      cursor[last] = replacement;
    }
    return copy;
  }
  function addUnknownKey(root: unknown, path: Path): unknown {
    const copy = structuredClone(root) as Json;
    let cursor = copy as unknown as Record<string | number, unknown>;
    for (const step of path) cursor = cursor[step] as Record<string | number, unknown>;
    if (cursor !== null && typeof cursor === 'object' && !Array.isArray(cursor)) cursor.__unexpected = 1;
    return copy;
  }

  it.each(SERVICE_KEYS)('%s: mutating any leaf, object or array never yields a non-key message', (service) => {
    const base = payload(service);
    let failures = 0;
    for (const path of paths(base)) {
      const attempts = [...MUTATIONS, REMOVE].map((m) => apply(base, path, m));
      attempts.push(addUnknownKey(base, path));
      for (const attempt of attempts) {
        const result = parse(attempt);
        if (result.success) continue;
        failures++;
        for (const issue of result.error.issues) {
          expect(isErrorKey(issue.message), `${service} ${path.join('.')}: "${issue.message}"`).toBe(true);
        }
      }
    }
    expect(failures).toBeGreaterThan(100);
  });
});

describe('e-bond-paper: purchaseFor (3 branches)', () => {
  const withPurchaseFor = (purchaseFor: Json) => payload('e-bond-paper', { ...eBondDetails(), purchaseFor });

  it('accepts self', () => {
    expect(parse(withPurchaseFor({ kind: 'self' })).success).toBe(true);
  });

  it('accepts another_individual with a name and address', () => {
    const value = { kind: 'another_individual', whomName: 'Sita Devi', whomAddress: 'House 4, Gandhi Road, Kagaznagar' };
    expect(parse(withPurchaseFor(value)).success).toBe(true);
    expect(issuePaths(withPurchaseFor({ kind: 'another_individual', whomName: 'Sita Devi' }))).toContain('details.purchaseFor.whomAddress');
    expect(messages(withPurchaseFor({ ...value, whomName: 'Sita 2' }))).toContain('errors.name.invalid');
    expect(messages(withPurchaseFor({ ...value, whomAddress: 'short' }))).toContain('errors.text.tooShort');
  });

  it('accepts organisation with every field', () => {
    const value = {
      kind: 'organisation',
      organisationName: 'Krishna Traders',
      representativeName: 'Ranjeet Yadav',
      representativeDesignation: 'Proprietor',
      organisationAddress: 'Main Road, Sirpur Kagaznagar',
    };
    expect(parse(withPurchaseFor(value)).success).toBe(true);
    const { representativeDesignation: _d, ...incomplete } = value;
    void _d;
    expect(issuePaths(withPurchaseFor(incomplete))).toContain('details.purchaseFor.representativeDesignation');
  });

  it('rejects an unknown kind and fields from another branch', () => {
    expect(parse(withPurchaseFor({ kind: 'company' })).success).toBe(false);
    expect(messages(withPurchaseFor({ kind: 'self', whomName: 'Sita Devi' }))).toEqual(['errors.field.unknown']);
  });
});

describe('e-bond-paper: stamp.denomination (3 branches, docs/03 A5.3 #1)', () => {
  const withStamp = (patch: Json) => {
    const details = eBondDetails();
    details.stamp = { ...(details.stamp as Json), ...patch };
    return payload('e-bond-paper', details);
  };
  const withDenomination = (denomination: unknown) => withStamp({ denomination });

  it.each(DENOMINATION_IDS)('accepts the preset %s', (id) => {
    expect(parse(withDenomination({ kind: 'preset', id })).success).toBe(true);
  });

  it('has the six owner-confirmed presets', () => {
    expect([...DENOMINATION_IDS]).toEqual(['inr-10', 'inr-20', 'inr-50', 'inr-100', 'inr-500', 'inr-1000']);
  });

  it.each(['inr-5', 'inr-2000', 'other', '100', '', 'INR-100'])('rejects the preset id %j', (id) => {
    expect(parse(withDenomination({ kind: 'preset', id })).success).toBe(false);
  });

  it('rejects a preset without an id and an other without an amount', () => {
    expect(parse(withDenomination({ kind: 'preset' })).success).toBe(false);
    expect(parse(withDenomination({ kind: 'other' })).success).toBe(false);
  });

  it.each([10, 11, 250, 499, 1500, 25_000, 500_000])('accepts a manual amount of %d', (amountInr) => {
    expect(parse(withDenomination({ kind: 'other', amountInr })).success).toBe(true);
  });

  it.each([9, 0, -10, 500_001, 1_000_000, 10.5, Number.NaN, Infinity])('rejects a manual amount of %s', (amountInr) => {
    expect(messages(withDenomination({ kind: 'other', amountInr }))).toContain('errors.amount.invalid');
  });

  it('rejects a manual amount given as text', () => {
    expect(parse(withDenomination({ kind: 'other', amountInr: '100' })).success).toBe(false);
  });

  it('accepts help_me_decide with no other fields', () => {
    expect(parse(withDenomination({ kind: 'help_me_decide' })).success).toBe(true);
    expect(messages(withDenomination({ kind: 'help_me_decide', amountInr: 100 }))).toEqual(['errors.field.unknown']);
    expect(messages(withDenomination({ kind: 'preset', id: 'inr-100', amountInr: 100 }))).toEqual(['errors.field.unknown']);
  });

  it('rejects the legacy flat shapes and an unknown kind', () => {
    expect(parse(withDenomination('inr-100')).success).toBe(false);
    expect(parse(withDenomination({ id: 'inr-100' })).success).toBe(false);
    expect(parse(withDenomination({ kind: 'custom', amountInr: 100 })).success).toBe(false);
  });

  it('checks category, quantity, declaration and PIN', () => {
    expect(parse(withStamp({ category: 'judicial' })).success).toBe(true);
    expect(parse(withStamp({ category: 'special-adhesive' })).success).toBe(true);
    expect(parse(withStamp({ category: 'e-stamp' })).success).toBe(false);
    for (const quantity of [0, 11, 1.5, '2']) {
      expect(messages(withStamp({ quantity })), String(quantity)).toContain('errors.quantity.invalid');
    }
    expect(parse(withStamp({ quantity: 1 })).success).toBe(true);
    expect(parse(withStamp({ quantity: 10 })).success).toBe(true);

    const declined = eBondDetails();
    declined.declarationAccepted = false;
    expect(messages(payload('e-bond-paper', declined))).toContain('errors.declaration.required');

    for (const pin of ['012345', '12345', '5042961', 'abcdef', '']) {
      const details = eBondDetails();
      ((details.applicant as Json).address as Json).pin = pin;
      expect(messages(payload('e-bond-paper', details)), pin).toContain('errors.pin.invalid');
    }
  });

  it('accepts a catalogue ID on the document type and rejects an unknown one', () => {
    expect(parse(withStamp({ documentType: { catalogueId: firstOfKind('agreement'), label: 'Agreement' } })).success).toBe(true);
    expect(messages(withStamp({ documentType: { catalogueId: 'agr-does-not-exist', label: 'Agreement' } }))).toContain(
      'errors.catalogue.invalid',
    );
  });
});

describe('notarise-now', () => {
  const withDate = (preferredDate: unknown) => withDetails('notarise-now', { preferredDate });

  it('accepts today, a Saturday and the 60th day (a Tuesday)', () => {
    expect(parse(withDate(istDate(0))).success).toBe(true); // Friday
    expect(parse(withDate(istDate(1))).success).toBe(true); // Saturday
    expect(parse(withDate(istDate(60))).success).toBe(true);
  });

  it('rejects Sundays, the past, day 61 and malformed dates', () => {
    expect(messages(withDate(istDate(2)))).toContain('errors.date.workingDay'); // Sunday 20 Dec
    expect(messages(withDate(istDate(-1)))).toContain('errors.date.workingDay');
    expect(messages(withDate(istDate(61)))).toContain('errors.date.workingDay');
    expect(messages(withDate('2026-02-30'))).toContain('errors.date.invalid');
    expect(messages(withDate('18/12/2026'))).toContain('errors.date.invalid');
    expect(parse(withDate(20261219)).success).toBe(false);
  });

  it('validates the other fields', () => {
    expect(parse(withDetails('notarise-now', { signatories: 0 })).success).toBe(false);
    expect(parse(withDetails('notarise-now', { signatories: 11 })).success).toBe(false);
    expect(parse(withDetails('notarise-now', { preferredSlot: '09-10' })).success).toBe(false);
    expect(parse(withDetails('notarise-now', { documentKind: 'will' })).success).toBe(false);
    expect(parse(withDetails('notarise-now', { notes: 'Bring two witnesses.' })).success).toBe(true);
  });

  describe('date and slot by residency', () => {
    const abroad = (details: Json): Json => {
      const base = payload('notarise-now', details);
      base.contact = {
        ...(base.contact as Json),
        phone: { country: 'AE', national: '050 123 4567' },
        residency: { kind: 'abroad', country: 'AE', timeZone: 'Asia/Dubai', callbackWindowIst: '16-19' },
      };
      return base;
    };
    const { preferredDate: _d, preferredSlot: _s, ...noSlot } = DETAILS['notarise-now']() as Json;
    void _d;
    void _s;

    it('requires a date and a slot for a person in India', () => {
      const result = parse(payload('notarise-now', noSlot));
      expect(result.success).toBe(false);
      expect(issuePaths(payload('notarise-now', noSlot))).toEqual(['details.preferredDate', 'details.preferredSlot']);
      expect(messages(payload('notarise-now', noSlot))).toEqual(['errors.field.required', 'errors.field.required']);
    });

    it('allows an NRI to leave both out', () => {
      expect(parse(abroad(noSlot)).success).toBe(true);
    });

    it('still validates a date an NRI does give, and asks for the matching slot', () => {
      expect(messages(abroad({ ...noSlot, preferredDate: istDate(2), preferredSlot: '10-12' }))).toContain(
        'errors.date.workingDay',
      );
      expect(issuePaths(abroad({ ...noSlot, preferredDate: istDate(1) }))).toEqual(['details.preferredSlot']);
      expect(issuePaths(abroad({ ...noSlot, preferredSlot: '10-12' }))).toEqual(['details.preferredDate']);
      expect(parse(abroad({ ...noSlot, preferredDate: istDate(1), preferredSlot: '10-12' })).success).toBe(true);
    });
  });

  describe('isWorkingDayWithin60DaysIST', () => {
    it('counts days on the India calendar, not UTC', () => {
      // 2026-12-17 20:00 UTC is already Friday 18 Dec 01:30 in India.
      const lateUtc = new Date('2026-12-17T20:00:00Z');
      expect(isWorkingDayWithin60DaysIST('2026-12-18', lateUtc)).toBe(true);
      expect(isWorkingDayWithin60DaysIST('2026-12-17', lateUtc)).toBe(false);
    });

    it('treats Sunday as closed and Monday to Saturday as open', () => {
      const monday = new Date('2026-12-14T05:00:00Z');
      const open = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'];
      for (const d of open) expect(isWorkingDayWithin60DaysIST(d, monday), d).toBe(true);
      expect(isWorkingDayWithin60DaysIST('2026-12-20', monday)).toBe(false);
    });

    it('rejects text that is not a date', () => {
      expect(isWorkingDayWithin60DaysIST('tomorrow', NOW)).toBe(false);
      expect(isWorkingDayWithin60DaysIST('', NOW)).toBe(false);
    });
  });
});

describe('document-drafting and affidavit', () => {
  it('drafting: needs a catalogue item or a custom title', () => {
    const { catalogueItemId: _c, ...noTitle } = DETAILS['document-drafting']();
    void _c;
    const result = parse(payload('document-drafting', noTitle));
    expect(result.success).toBe(false);
    expect(messages(payload('document-drafting', noTitle))).toContain('errors.document.titleRequired');
    expect(issuePaths(payload('document-drafting', noTitle))).toContain('details.customTitle');
    expect(parse(payload('document-drafting', { ...noTitle, customTitle: 'Gift of a motorcycle' })).success).toBe(true);
  });

  it('drafting: the catalogue item must be a deed, agreement or NRI title', () => {
    for (const kind of ['deed', 'agreement', 'nri'] as const) {
      expect(parse(withDetails('document-drafting', { catalogueItemId: firstOfKind(kind) })).success, kind).toBe(true);
    }
    expect(messages(withDetails('document-drafting', { catalogueItemId: firstOfKind('affidavit') }))).toContain('errors.catalogue.invalid');
    expect(messages(withDetails('document-drafting', { catalogueItemId: 'made-up' }))).toContain('errors.catalogue.invalid');
  });

  it('drafting: bounds on parties and facts', () => {
    expect(parse(withDetails('document-drafting', { partiesCount: 0 })).success).toBe(false);
    expect(parse(withDetails('document-drafting', { partiesCount: 21 })).success).toBe(false);
    expect(parse(withDetails('document-drafting', { briefFacts: 'short' })).success).toBe(false);
    expect(parse(withDetails('document-drafting', { briefFacts: 'x'.repeat(1001) })).success).toBe(false);
    expect(parse(withDetails('document-drafting', { involvesImmovableProperty: true, propertyDistrict: 'Asifabad' })).success).toBe(true);
  });

  it('affidavit: needs a catalogue item or a custom title, and the item must be an affidavit', () => {
    const { catalogueItemId: _c, ...noTitle } = DETAILS.affidavit();
    void _c;
    expect(messages(payload('affidavit', noTitle))).toContain('errors.document.titleRequired');
    expect(parse(payload('affidavit', { ...noTitle, customTitle: 'Affidavit of residence' })).success).toBe(true);
    expect(messages(withDetails('affidavit', { catalogueItemId: firstOfKind('deed') }))).toContain('errors.catalogue.invalid');
    expect(parse(withDetails('affidavit', { executionPlace: 'abroad_consulate' })).success).toBe(true);
    expect(parse(withDetails('affidavit', { executionPlace: 'home' })).success).toBe(false);
  });
});

describe('meeseva-application: checklist gate', () => {
  const ids = meeseva.service.checklist.map((i) => i.id);
  const answers = (): Record<string, string> => Object.fromEntries(ids.map((id) => [id, 'have']));

  it('accepts a checklist that answers every item', () => {
    expect(parse(withDetails('meeseva-application', { checklist: answers() })).success).toBe(true);
  });

  it('rejects a checklist with a missing item and names it', () => {
    const partial = answers();
    delete partial[ids[0] as string];
    const value = withDetails('meeseva-application', { checklist: partial });
    expect(messages(value)).toEqual(['errors.checklist.incomplete']);
    expect(issuePaths(value)).toEqual([`details.checklist.${ids[0]}`]);
  });

  it('rejects an empty checklist', () => {
    const issues = issuePaths(withDetails('meeseva-application', { checklist: {} }));
    expect(issues).toHaveLength(ids.length);
  });

  it('rejects extra items and names them', () => {
    const value = withDetails('meeseva-application', { checklist: { ...answers(), 'not-an-item': 'have' } });
    expect(messages(value)).toEqual(['errors.checklist.unknownItem']);
    expect(issuePaths(value)).toEqual(['details.checklist.not-an-item']);
  });

  it('rejects an item of another service', () => {
    const other = MEESEVA_DEPARTMENTS.flatMap((d) => d.services).find((s) => s.id !== meeseva.service.id && s.checklist.length > 0);
    expect(other).toBeDefined();
    const foreignId = other?.checklist[0]?.id ?? '';
    const value = withDetails('meeseva-application', { checklist: { ...answers(), [foreignId]: 'have' } });
    expect(messages(value)).toContain('errors.checklist.unknownItem');
  });

  it('reports both a missing and an extra item', () => {
    const swapped = answers();
    delete swapped[ids[0] as string];
    swapped['bogus-item'] = 'need_help';
    expect(messages(withDetails('meeseva-application', { checklist: swapped })).sort()).toEqual([
      'errors.checklist.incomplete',
      'errors.checklist.unknownItem',
    ]);
  });

  it('rejects an unknown service or department', () => {
    expect(issuePaths(withDetails('meeseva-application', { serviceId: 'no-such-service' }))).toContain('details.serviceId');
    expect(parse(withDetails('meeseva-application', { departmentId: 'no-such-department' })).success).toBe(false);
  });

  it('rejects an answer other than have or need_help', () => {
    for (const answer of ['yes', 'no', '', true, null]) {
      expect(parse(withDetails('meeseva-application', { checklist: { ...answers(), [ids[0] as string]: answer } })).success).toBe(false);
    }
  });
});

describe('advocate services', () => {
  it.each(['legal-suggestion', 'hire-an-advocate', 'advocate-notice'] as const)('%s requires the BCI acknowledgement', (service) => {
    expect(messages(withDetails(service, { bciAcknowledged: false }))).toContain('errors.bci.required');
    expect(messages(withDetails(service, { bciAcknowledged: undefined }))).toContain('errors.bci.required');
  });

  it('legal-suggestion: urgency, mode, deadline and fact length', () => {
    expect(parse(withDetails('legal-suggestion', { urgency: 'deadline_soon', deadlineDate: istDate(5) })).success).toBe(true);
    expect(parse(withDetails('legal-suggestion', { urgency: 'whenever' })).success).toBe(false);
    expect(parse(withDetails('legal-suggestion', { consultationMode: 'letter' })).success).toBe(false);
    expect(parse(withDetails('legal-suggestion', { briefFacts: 'too short' })).success).toBe(false);
    expect(parse(withDetails('legal-suggestion', { issueArea: 'astrology' })).success).toBe(false);
  });

  it('hire-an-advocate: languages must be 1 to 4 known codes', () => {
    expect(parse(withDetails('hire-an-advocate', { languages: ['ur'] })).success).toBe(true);
    expect(parse(withDetails('hire-an-advocate', { languages: [] })).success).toBe(false);
    expect(parse(withDetails('hire-an-advocate', { languages: ['en', 'te', 'hi', 'ur', 'en'] })).success).toBe(false);
    expect(parse(withDetails('hire-an-advocate', { languages: ['fr'] })).success).toBe(false);
    expect(parse(withDetails('hire-an-advocate', { forum: 'supreme_court' })).success).toBe(false);
    expect(parse(withDetails('hire-an-advocate', { courtLocation: 'Asifabad', caseNumber: 'OS 12 of 2026' })).success).toBe(true);
  });

  describe('advocate-notice: nested union', () => {
    const publicNotice = {
      kind: 'public_notice',
      topic: 'name_change',
      publication: 'telugu_daily',
      district: 'Komaram Bheem Asifabad',
      briefFacts: 'I have changed my name by affidavit and want it published.',
    };
    const withNotice = (notice: unknown) => withDetails('advocate-notice', { notice });
    const legalNotice = () => DETAILS['advocate-notice']().notice as Json;

    it('accepts a legal notice and a public notice', () => {
      expect(parse(withNotice(legalNotice())).success).toBe(true);
      expect(parse(withNotice(publicNotice)).success).toBe(true);
    });

    it('requires the advocate-review acknowledgement', () => {
      expect(messages(withDetails('advocate-notice', { advocateReviewAcknowledged: false }))).toContain('errors.advocateReview.required');
    });

    it('rejects fields that belong to the other branch', () => {
      expect(messages(withNotice({ ...publicNotice, amountInr: 100 }))).toEqual(['errors.field.unknown']);
      expect(messages(withNotice({ ...legalNotice(), publication: 'both' }))).toEqual(['errors.field.unknown']);
    });

    it('rejects an unknown kind or topic', () => {
      expect(parse(withNotice({ ...legalNotice(), kind: 'court_notice' })).success).toBe(false);
      expect(parse(withNotice({ ...legalNotice(), topic: 'name_change' })).success).toBe(false);
      expect(parse(withNotice({ ...publicNotice, topic: 'cheque_dishonour' })).success).toBe(false);
    });

    it('bounds the amount', () => {
      expect(parse(withNotice({ ...legalNotice(), amountInr: 1 })).success).toBe(true);
      expect(parse(withNotice({ ...legalNotice(), amountInr: 100_000_000 })).success).toBe(true);
      for (const amountInr of [0, -5, 100_000_001, 99.5]) {
        expect(messages(withNotice({ ...legalNotice(), amountInr })), String(amountInr)).toContain('errors.amount.invalid');
      }
    });

    it('bounds the facts: public notice allows 1000 characters, legal notice 1500', () => {
      expect(parse(withNotice({ ...publicNotice, briefFacts: 'x'.repeat(1001) })).success).toBe(false);
      expect(parse(withNotice({ ...publicNotice, briefFacts: 'x'.repeat(1000) })).success).toBe(true);
      expect(parse(withNotice({ ...legalNotice(), briefFacts: 'x'.repeat(1501) })).success).toBe(false);
    });
  });
});

describe('pan-card: NSDL PAN support (9th service)', () => {
  const pan = (patch: Json) => withDetails('pan-card', patch);
  const pathsOf = (value: unknown) => issuePaths(value);

  it('accepts a new PAN or a correction, for an individual or a business', () => {
    expect(parse(pan({})).success).toBe(true);
    expect(parse(pan({ applicantType: 'business', businessType: 'company' })).success).toBe(true);
    expect(parse(pan({ requestType: 'correction', detailsToCorrect: ['fathers_name', 'photo_signature'] })).success).toBe(true);
    expect(
      parse(pan({ requestType: 'correction', applicantType: 'business', businessType: 'huf', detailsToCorrect: ['name', 'dob_or_registration', 'address', 'contact_details'] }))
        .success,
    ).toBe(true);
    expect(parse(pan({ notes: 'Please call after 6 PM.' })).success).toBe(true);
  });

  it('offers only the two request types and the two applicant types', () => {
    for (const requestType of ['reprint', 'tan', 'new_tan', '']) expect(parse(pan({ requestType })).success, requestType).toBe(false);
    for (const applicantType of ['nri', 'minor', 'company']) expect(parse(pan({ applicantType })).success, applicantType).toBe(false);
    expect(parse(pan({ applicantType: 'business', businessType: 'government' })).success).toBe(false);
  });

  it('a business must name its type, and an individual sends none', () => {
    expect(messages(pan({ applicantType: 'business' }))).toEqual(['errors.field.required']);
    expect(pathsOf(pan({ applicantType: 'business' }))).toEqual(['details.businessType']);
    expect(messages(pan({ businessType: 'trust' }))).toEqual(['errors.field.invalid']);
    expect(pathsOf(pan({ businessType: 'trust' }))).toEqual(['details.businessType']);
  });

  it('a correction names at least one detail, and a new PAN sends none', () => {
    for (const detailsToCorrect of [undefined, []]) {
      const body = pan({ requestType: 'correction', detailsToCorrect });
      expect(messages(body)).toEqual(['errors.field.required']);
      expect(pathsOf(body)).toEqual(['details.detailsToCorrect']);
    }
    expect(messages(pan({ detailsToCorrect: ['name'] }))).toEqual(['errors.field.invalid']);
  });

  it('a business cannot correct individual-only details', () => {
    for (const field of ['fathers_name', 'photo_signature']) {
      const body = pan({ requestType: 'correction', applicantType: 'business', businessType: 'firm_llp', detailsToCorrect: ['name', field] });
      expect(messages(body), field).toEqual(['errors.field.invalid']);
      expect(pathsOf(body), field).toEqual(['details.detailsToCorrect']);
    }
  });

  it('rejects unknown, repeated or too many correction details', () => {
    expect(parse(pan({ requestType: 'correction', detailsToCorrect: ['pan_number'] })).success).toBe(false);
    expect(parse(pan({ requestType: 'correction', detailsToCorrect: ['name', 'name'] })).success).toBe(false);
    expect(parse(pan({ requestType: 'correction', detailsToCorrect: 'name' })).success).toBe(false);
  });

  it('never takes a PAN, Aadhaar or OTP value', () => {
    for (const key of ['panNumber', 'pan', 'aadhaarNumber', 'otp', 'acknowledgementNumber']) {
      expect(messages(pan({ [key]: 'x' })), key).toEqual(['errors.field.unknown']);
    }
    expect(messages(pan({ notes: 'My PAN is ABCPE1234F' }))).toEqual(['errors.text.governmentId']);
    expect(messages(pan({ notes: 'Aadhaar 2345 6789 0123' }))).toEqual(['errors.text.governmentId']);
    expect(parse(pan({ notes: 'x'.repeat(501) })).success).toBe(false);
  });
});

describe('text handling inside the schema', () => {
  it('sanitises multi-line fields but keeps line breaks', () => {
    const result = parse(withDetails('legal-suggestion', { briefFacts: 'First paragraph.\r\n\r\n\r\n\r\nSecond   paragraph.' }));
    expect(result.success).toBe(true);
    if (result.success && result.data.service === 'legal-suggestion') {
      expect(result.data.details.briefFacts).toBe('First paragraph.\n\nSecond paragraph.');
    }
  });

  it('flattens line breaks in single-line fields', () => {
    const result = parse(withDetails('affidavit', { receivingAuthority: 'Passport\nSeva  Kendra' }));
    expect(result.success).toBe(true);
    if (result.success && result.data.service === 'affidavit') {
      expect(result.data.details.receivingAuthority).toBe('Passport Seva Kendra');
    }
  });

  it('measures length after sanitising, so invisible characters do not count', () => {
    expect(parse(withDetails('affidavit', { receivingAuthority: 'A\u200B\u200B' })).success).toBe(false); // 1 visible character, min 2
  });

  it('accepts Telugu and Hindi names with joiners', () => {
    const base = payload('affidavit');
    (base.contact as Json).fullName = '\u0C30\u0C3E\u0C35\u0C41 \u0C15\u0C4D\u200C\u0C37';
    expect(parse(base).success).toBe(true);
    (base.contact as Json).fullName = '\u0930\u093E\u091C\u0940\u0935 \u0915\u0941\u092E\u093E\u0930';
    expect(parse(base).success).toBe(true);
  });

  it('accepts names with an apostrophe, hyphen and full stop', () => {
    const base = payload('affidavit');
    (base.contact as Json).fullName = "Mary-Ann D'Souza Jr.";
    expect(parse(base).success).toBe(true);
  });
});

describe('EnquiryResponse (docs/03 A5.4)', () => {
  const ref = newEnquiryRef();
  const ok = [
    { ok: true, state: 'accepted', ref },
    { ok: true, state: 'duplicate', ref },
    { ok: false, state: 'invalid', fieldErrors: { 'contact.phone': ['errors.phone.invalid'] } },
    { ok: false, state: 'forbidden' },
    { ok: false, state: 'throttled', retryAfterS: 60, summary: 'Name: Asha' },
    { ok: false, state: 'not_delivered', ref, persisted: false, summary: 'Service: affidavit' },
  ];

  it.each(ok)('accepts %j', (value) => {
    expect(EnquiryResponse.safeParse(value).success).toBe(true);
  });

  it.each([
    { ok: true, state: 'accepted', ref: 'not-a-ref' },
    { ok: true, state: 'accepted' },
    { ok: false, state: 'forbidden', extra: 1 },
    { ok: true, state: 'forbidden' },
    { ok: false, state: 'throttled', retryAfterS: -1, summary: '' },
    { ok: false, state: 'throttled', retryAfterS: 1.5, summary: '' },
    { ok: false, state: 'not_delivered', ref, summary: '' },
    { ok: false, state: 'invalid', fieldErrors: { a: 'x' } },
    { ok: false, state: 'throttled', retryAfterS: 5, summary: 'x'.repeat(3001) },
    { state: 'accepted' },
    null,
  ])('rejects %j', (value) => {
    expect(EnquiryResponse.safeParse(value).success).toBe(false);
  });
});

describe('type surface', () => {
  it('exposes the form input type separately from the parsed output', () => {
    const input: EnquiryRequestInput = payload('affidavit') as unknown as EnquiryRequestInput;
    const result = EnquiryRequest.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.contact.phone.e164).toBe('+919876543210');
  });
});
