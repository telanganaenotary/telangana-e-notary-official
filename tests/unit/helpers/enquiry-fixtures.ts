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

/** Applicant details (client request 2026-12): asked first on six services. */
const applicant = () => ({
  relation: 'wife_of',
  relativeName: 'Ravi Rao',
  gender: 'female',
  address: '12-3-45 Main Road, Sirpur Kagaznagar, Komaram Bheem Asifabad, Telangana 504296',
});

export const eBondDetails = (patch: Json = {}): Json => ({
  purchaseFor: { kind: 'self' },
  applicant: applicant(),
  stamp: {
    category: 'non-judicial',
    denomination: { kind: 'preset', id: 'inr-100' },
    quantity: 2,
    documentType: { label: 'Rental agreement' },
    purpose: 'Rental agreement for a shop in Sirpur Kagaznagar',
    placeOfUse: { state: 'telangana', district: 'Komaram Bheem Asifabad' },
    ...patch,
  },
  declarationAccepted: true,
  delivery: 'soft_copy_and_doorstep',
});

export const DETAILS: Record<ServiceKey, () => Json> = {
  'e-bond-paper': () => eBondDetails(),
  'notarise-now': () => ({
    applicant: applicant(),
    documentKind: 'affidavit',
    documentStatus: 'ready_printed',
    signatories: 2,
    preferredDate: workingDate(),
    preferredSlot: '10-12',
    notes: 'Bring two witnesses.',
    delivery: 'soft_copy_only',
  }),
  'document-drafting': () => ({
    applicant: applicant(),
    catalogueItemId: catalogueId('deed'),
    parties: [
      { fullName: 'Ravi Kumar', relation: 'son_of', relativeName: 'Ramesh Kumar', age: 45, address: '5-6-7 Station Road, Mancherial' },
      { fullName: 'Lakshmi Devi', relation: 'wife_of', relativeName: 'Suresh Rao', age: 38, address: '12-3 Market Street, Sirpur Kagaznagar' },
    ],
    involvesImmovableProperty: true,
    propertyDistrict: 'Adilabad',
    briefFacts: 'Sale of an agricultural plot between two family members.',
    needs: { stampPaper: true, notarisation: false, registrationGuidance: true },
    delivery: 'soft_copy_and_doorstep',
  }),
  affidavit: () => ({
    applicant: applicant(),
    catalogueItemId: catalogueId('affidavit'),
    purpose: 'Name correction on an application form',
    deponentIsApplicant: true,
    executionPlace: 'office_india',
    denomination: 'inr-100',
    delivery: 'soft_copy_only',
  }),
  'meeseva-application': () => ({
    applicant: applicant(),
    departmentId: meeseva.department.id,
    serviceId: meeseva.service.id,
    checklist: Object.fromEntries(meeseva.service.checklist.map((item, i) => [item.id, i % 2 === 0 ? 'have' : 'need_help'])),
    fscNumber: 'FSN578059416777',
    notes: 'Mornings are best.',
    delivery: 'soft_copy_only',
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
    parties: [
      { fullName: 'Asha Rao', relation: 'daughter_of', relativeName: 'Venkat Rao', age: 41, address: '2-4-6 Main Road, Adilabad' },
      { fullName: 'Ravi Kumar', relation: 'son_of', relativeName: 'Ramesh Kumar', age: 45, address: '5-6-7 Station Road, Mancherial' },
    ],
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
    delivery: 'soft_copy_and_doorstep',
  }),
  'pan-card': () => ({
    applicant: applicant(),
    requestType: 'correction',
    applicantType: 'business',
    businessType: 'firm_llp',
    detailsToCorrect: ['name', 'address'],
    notes: 'The firm moved to a new office last year.',
    delivery: 'soft_copy_only',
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
