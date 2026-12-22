import { PRIVACY_POLICY_VERSION } from '@/content/en/legal/versions';
import { ALL_CATALOGUE_ITEMS } from '@/data/catalogue';
import { MEESEVA_DEPARTMENTS } from '@/data/meeseva/departments';
import { EnquiryRequest } from '@/lib/domain/enquiry/schema';
import type { ServiceKey } from '@/lib/domain/services/keys';

export type Json = Record<string, unknown>;

/** A Monday to Saturday date within the next 60 days, on the India calendar, as YYYY-MM-DD. */
export function workingDate(): string {
  for (let days = 1; days < 10; days += 1) {
    const d = new Date(Date.now() + 330 * 60_000 + days * 86_400_000);
    if (d.getUTCDay() !== 0) return d.toISOString().slice(0, 10);
  }
  throw new Error('unreachable');
}

const catalogueId = (kind: string): string => {
  const item = ALL_CATALOGUE_ITEMS.find((i) => i.kind === kind);
  if (!item) throw new Error(`no catalogue item of kind ${kind}`);
  return item.id;
};

const meeseva = (() => {
  const department = MEESEVA_DEPARTMENTS.find((d) => d.services.some((s) => s.checklist.length >= 2));
  const service = department?.services.find((s) => s.checklist.length >= 2);
  if (!department || !service) throw new Error('no MeeSeva service with 2+ checklist items');
  return { department, service };
})();

export const IDEMPOTENCY_KEY = '3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f';

export const envelope = (): Json => ({
  contact: {
    fullName: 'Asha Rao',
    phone: { country: 'IN', national: '098765 43210' },
    preferredContact: 'call',
    preferredLanguage: 'te',
    residency: { kind: 'india', district: 'adilabad' },
  },
  consent: { privacyNotice: true, whatsappUpdates: false, policyVersion: PRIVACY_POLICY_VERSION },
  meta: {
    idempotencyKey: IDEMPOTENCY_KEY,
    turnstileToken: 'turnstile-token-value',
    hp: '',
    elapsedMs: 6000,
    sourcePath: '/services/affidavit',
  },
});

const address = () => ({
  line1: '12-3-45 Main Road',
  villageTown: 'Sirpur Kagaznagar',
  mandal: 'Kagaznagar',
  district: 'Komaram Bheem Asifabad',
  state: 'telangana',
  pin: '504296',
});

export const eBondDetails = (patch: Json = {}): Json => ({
  purchaseFor: { kind: 'self' },
  applicant: { gender: 'female', relation: 'wife_of', relativeName: 'Ravi Rao', address: address() },
  stamp: {
    category: 'non-judicial',
    denomination: { kind: 'preset', id: 'inr-100' },
    quantity: 2,
    documentType: { label: 'Rental agreement' },
    purpose: 'Rental agreement for a shop in Sirpur Kagaznagar',
    placeOfUse: { state: 'telangana', district: 'Komaram Bheem Asifabad' },
    ...patch,
  },
  collection: 'in_person_office',
  declarationAccepted: true,
});

export const DETAILS: Record<ServiceKey, () => Json> = {
  'e-bond-paper': () => eBondDetails(),
  'notarise-now': () => ({
    documentKind: 'affidavit',
    documentStatus: 'ready_printed',
    signatories: 2,
    preferredDate: workingDate(),
    preferredSlot: '10-12',
    notes: 'Bring two witnesses.',
  }),
  'document-drafting': () => ({
    catalogueItemId: catalogueId('deed'),
    partiesCount: 2,
    involvesImmovableProperty: true,
    propertyDistrict: 'Adilabad',
    briefFacts: 'Sale of an agricultural plot between two family members.',
    needs: { stampPaper: true, notarisation: false, registrationGuidance: true },
  }),
  affidavit: () => ({
    catalogueItemId: catalogueId('affidavit'),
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
    notes: 'Mornings are best.',
  }),
  'legal-suggestion': () => ({
    bciAcknowledged: true,
    issueArea: 'tenancy_rent',
    briefFacts: 'The landlord has asked me to vacate without a written notice.',
    urgency: 'within_week',
    deadlineDate: workingDate(),
    consultationMode: 'phone',
  }),
  'hire-an-advocate': () => ({
    bciAcknowledged: true,
    practiceArea: 'property_land',
    matterStage: 'pre_litigation',
    forum: 'district_court',
    courtLocation: 'Mancherial',
    caseNumber: 'OS 12/2026',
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
      eventDate: '2026-11-01',
      bankReturnMemoDate: '2026-11-10',
      amountInr: 150000,
      briefFacts: 'A cheque given for a loan was returned unpaid by the bank.',
    },
  }),
  'pan-card': () => ({
    requestType: 'correction',
    applicantType: 'business',
    businessType: 'firm_llp',
    detailsToCorrect: ['name', 'address'],
    notes: 'The firm moved to a new office last year.',
  }),
};

export const payload = (service: ServiceKey, details: Json = DETAILS[service]()): Json => ({
  service,
  ...envelope(),
  details,
});

/** A parsed, sanitised request. Throws when the fixture stops matching the schema. */
export function parsed(service: ServiceKey, details?: Json, patch: (p: Json) => void = () => undefined): EnquiryRequest {
  const body = payload(service, details);
  patch(body);
  return EnquiryRequest.parse(body);
}
