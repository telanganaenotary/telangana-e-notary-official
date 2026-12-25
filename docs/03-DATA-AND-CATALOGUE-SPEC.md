# 03 · Data and Catalogue Specification

This is the single source of truth for every data shape in Phase 1. Code blocks are **specifications**: implementation must match names, types and limits exactly. Sources: the owner's reference PDFs (Deed & Agreement list, Affidavit Master Catalogue, Stamp Paper Directory, MeeSeva checklist, e-Stamp form guide) and a photo of the Telangana Registration & Stamps "Sale of Stamps (New Changes)" vendor screen.

---

## 1. Service keys (code constants, `src/lib/domain/services/keys.ts`)

```ts
export const SERVICE_KEYS = [
  'e-bond-paper', 'notarise-now', 'document-drafting', 'affidavit',
  'meeseva-application', 'legal-suggestion', 'hire-an-advocate', 'advocate-notice',
] as const;
export type ServiceKey = (typeof SERVICE_KEYS)[number];

export const ADVOCATE_SERVICES = ['legal-suggestion', 'hire-an-advocate', 'advocate-notice'] as const satisfies readonly ServiceKey[];
export const coreServiceDocId = (key: ServiceKey) => `coreService-${key}` as const;
export const serviceHref = (key: ServiceKey) => `/services/${key}` as const; // slug === key, permanently
```

---

## 2. Sanity schemas

Common: `apiVersion = '2026-12-01'`, Free plan, datasets `production` and `development` (both **public**). Exactly **one** document type, `coreService`. No image or file fields anywhere (ADR-04, ADR-08). Everything stored is public website content.

### 2.1 `coreService` (8 fixed documents)

```ts
// src/sanity/schemaTypes/core-service.ts
defineType({
  name: 'coreService', title: 'Core Service', type: 'document',
  groups: [{ name: 'content', default: true }, { name: 'fees' }, { name: 'faq' }, { name: 'seo' }, { name: 'system' }],
  fields: [
    defineField({ name: 'serviceKey', type: 'string', group: 'system', readOnly: true,
      options: { list: SERVICE_KEYS.map((k) => ({ title: k, value: k })) },
      validation: (r) => r.required() }),
    defineField({ name: 'slug', type: 'slug', group: 'system', readOnly: true,
      description: 'Fixed. Equals the service key. Changing URLs needs a developer and a redirect.',
      validation: (r) => r.required().custom((v, ctx) =>
        v?.current === (ctx.document as { serviceKey?: string })?.serviceKey || 'Slug must equal serviceKey') }),
    defineField({ name: 'title', type: 'string', group: 'content', validation: (r) => r.required().min(3).max(60)
      .custom(noBannedWords) }),                       // best/top/expert/No.1/guaranteed/official/govt…
    defineField({ name: 'shortDescription', type: 'text', rows: 3, group: 'content',
      validation: (r) => r.required().min(40).max(180).custom(noBannedWords) }),
    defineField({ name: 'description', type: 'array', group: 'content',
      of: [{ type: 'block', styles: [{ title: 'Normal', value: 'normal' }, { title: 'H3', value: 'h3' }],
             lists: [{ title: 'Bullet', value: 'bullet' }, { title: 'Numbered', value: 'number' }],
             marks: { decorators: [{ title: 'Strong', value: 'strong' }, { title: 'Emphasis', value: 'em' }], annotations: [] } }],
      validation: (r) => r.required().max(40) }),     // max 40 blocks; no links (keeps copy reviewable)
    defineField({ name: 'turnaround', type: 'object', group: 'content', fields: [
      defineField({ name: 'label', type: 'string', validation: (r) => r.required().max(80) }),        // "Usually the same working day"
      defineField({ name: 'typicalWorkingDays', type: 'number', validation: (r) => r.min(0).max(60).integer() }),
    ] }),
    defineField({ name: 'feeGuidance', type: 'array', group: 'fees', of: [{ type: 'feeLine' }],
      validation: (r) => r.max(10) }),
    defineField({ name: 'feeNote', type: 'text', rows: 2, group: 'fees', validation: (r) => r.max(280) }),
    defineField({ name: 'requiredProofs', type: 'array', group: 'content', of: [{ type: 'proofItem' }],
      validation: (r) => r.max(20) }),
    defineField({ name: 'faqs', type: 'array', group: 'faq', of: [{ type: 'faqItem' }], validation: (r) => r.max(12) }),
    defineField({ name: 'isActive', type: 'boolean', group: 'system', initialValue: true }),
    defineField({ name: 'pausedMessage', type: 'string', group: 'system',
      hidden: ({ document }) => document?.isActive !== false, validation: (r) => r.max(160) }),
    defineField({ name: 'displayOrder', type: 'number', group: 'system',
      validation: (r) => r.required().integer().min(1).max(8).custom(uniqueDisplayOrder) }),
    defineField({ name: 'seo', type: 'object', group: 'seo', fields: [
      defineField({ name: 'title', type: 'string', validation: (r) => r.max(60) }),
      defineField({ name: 'description', type: 'text', rows: 2, validation: (r) => r.min(70).max(160) }),
    ] }),
  ],
  preview: { select: { title: 'title', isActive: 'isActive', order: 'displayOrder' },
    prepare: ({ title, isActive, order }) => ({ title: `${order}. ${title}`, subtitle: isActive === false ? 'PAUSED' : 'Active' }) },
});

// objects
feeLine   = { label: string(≤60, req), payableTo: 'government'|'operator'|'notary'|'advocate' (req),
              amountType: 'fixed'|'from'|'range'|'actuals'|'on_request' (req),
              amountMin?: number(≥0, int), amountMax?: number(≥amountMin), note?: string(≤120) }
proofItem = { label: string(≤80, req), necessity: 'usually'|'if_applicable' (req), note?: string(≤140) }
              // UI renders "Bring originals to the office. Do not send copies online."
faqItem   = { question: string(≤120, req), answer: text(≤600, req) }
```

The statutory sub-label and compliance note for each service are **not** in this schema. They are static (`src/content/en/services-static.ts`) so the CMS cannot remove them.

### 2.2 No enquiry schema (Revision 2)

Sanity datasets are **public** on the Free plan, so Sanity stores no enquiry, consultation, consent or delivery data. Do **not** create an `enquiry` type, an Enquiry Tracker, a Sanity write token, `SanityEnquiryRepository`, an erasure action or a retention cron. The enquiry record shape lives in code (`EnquiryRecord`, §4). In Phase 1 it is delivered by email and WhatsApp only. In Phase 2 it is persisted in PostgreSQL (docs/07).

### 2.3 Studio Desk structure (`src/sanity/structure.ts`)

```text
Telangana eNotary
└─ 🧩 8 Core Services            8 fixed items → S.document().schemaType('coreService').documentId('coreService-<key>')
                                 (ordered by the canonical SERVICE_KEYS order, titles from fallback)
```

No other list items. Generic "document type" lists are hidden.

### 2.4 Studio guards (`sanity.config.ts` → `document`, `schema`)

| Guard | Implementation |
|---|---|
| Only one document type exists | `schema.types = [coreService, ...objects]`. CI rejects any other `type: 'document'` (tech.md §6) |
| No new core services | `newDocumentOptions: (prev) => prev.filter((t) => t.templateId !== 'coreService')` |
| Core services cannot be deleted, duplicated or unpublished | `actions` for `coreService`: remove `delete`, `duplicate`, `unpublish` |
| Slug and key immutable | `readOnly: true` + custom validation `slug == serviceKey` |
| Unique display order | async `uniqueDisplayOrder` validator via `getClient({ apiVersion })` (runs with the editor's own Studio session) |
| Public-content reminder | Studio banner on every document: "Everything here is public on the internet. Never enter personal data." |
| Vision tool | Plugin loaded only when `process.env.NODE_ENV === 'development'` |
| Data integrity even if guards are bypassed via API | `ServiceContentRepository` merge (§3) always yields 8 services |

### 2.5 GROQ

```groq
// CORE_SERVICES_QUERY  (server, anonymous read of the public dataset, perspective "published", useCdn false)
*[_type == "coreService" && !(_id in path("drafts.**"))] | order(displayOrder asc) {
  "key": serviceKey, title, "slug": slug.current, shortDescription, description,
  turnaround{label, typicalWorkingDays},
  feeGuidance[]{label, payableTo, amountType, amountMin, amountMax, note}, feeNote,
  requiredProofs[]{label, necessity, note},
  faqs[]{question, answer},
  isActive, pausedMessage, displayOrder, seo{title, description}, _updatedAt
}

// Webhook "core-services-revalidate" (one per dataset; the Free plan allows 2 GROQ webhooks)
//   filter:      _type == "coreService"
//   projection:  { _id, _type, "key": serviceKey }
//   triggers:    create, update, delete · drafts: off · versions: off · HTTP POST · secret: SANITY_WEBHOOK_SECRET

// CI public-content check (run on each deploy from GitHub Actions; anonymous)
count(*[!(_type in ["coreService"]) && !(_id in path("_.**")) && !(_id in path("drafts.**"))])   // must be 0
```

---

## 3. `ServiceContentRepository` contract and static fallback

```ts
// src/lib/domain/services/content-schema.ts
export const FeeLine = z.strictObject({
  label: z.string().min(1).max(60),
  payableTo: z.enum(['government', 'operator', 'notary', 'advocate']),
  amountType: z.enum(['fixed', 'from', 'range', 'actuals', 'on_request']),
  amountMin: z.number().int().nonnegative().optional(),
  amountMax: z.number().int().nonnegative().optional(),
  note: z.string().max(120).optional(),
});
export const CoreServiceContent = z.strictObject({
  key: z.enum(SERVICE_KEYS), slug: z.enum(SERVICE_KEYS), title: z.string().min(3).max(60),
  shortDescription: z.string().min(40).max(180),
  description: z.array(PortableTextBlock).max(40),     // structural Zod for block/span/markDefs
  turnaround: z.strictObject({ label: z.string().max(80), typicalWorkingDays: z.number().int().optional() }),
  feeGuidance: z.array(FeeLine).max(10), feeNote: z.string().max(280).optional(),
  requiredProofs: z.array(z.strictObject({ label: z.string().max(80), necessity: z.enum(['usually', 'if_applicable']), note: z.string().max(140).optional() })).max(20),
  faqs: z.array(z.strictObject({ question: z.string().max(120), answer: z.string().max(600) })).max(12),
  isActive: z.boolean(), pausedMessage: z.string().max(160).optional(),
  displayOrder: z.number().int().min(1).max(8),
  seo: z.strictObject({ title: z.string().max(60).optional(), description: z.string().max(160).optional() }),
  source: z.enum(['sanity', 'fallback']),             // added by the repository, not stored in Sanity
});
export type CoreServiceContent = z.infer<typeof CoreServiceContent>;

// src/lib/ports/service-content-repository.ts
export interface ServiceContentRepository {
  /** Always exactly 8 entries, sorted by displayOrder, then SERVICE_KEYS order. Never throws. */
  listAll(): Promise<readonly CoreServiceContent[]>;
  /** Paused services are included (pages stay 200). Never throws; unknown key → undefined. */
  getByKey(key: ServiceKey): Promise<CoreServiceContent | undefined>;
}
```

Fallback contract (`src/data/services-fallback.ts`):
1. Exports `SERVICES_FALLBACK: Readonly<Record<ServiceKey, Omit<CoreServiceContent, 'source'>>>`, which must parse with `CoreServiceContent.omit({ source: true })` in a unit test.
2. It is the **seed source**. `scripts/seed-core-services.ts` writes each entry with `createIfNotExists({ _id: coreServiceDocId(key), _type: 'coreService', ... })`, so a re-run never overwrites owner edits.
3. Merge: Sanity document valid → use it (`source: 'sanity'`). Missing or invalid → fallback entry (`source: 'fallback'`) plus one warning log per key per cache fill.
4. Fee figures in the fallback default to `amountType: 'on_request'` until the owner confirms prices. This prevents publishing unverified prices.

---

## 4. Ports for enquiries and notifications

```ts
// src/lib/ports/enquiry-repository.ts
export interface EnquiryRepository {
  /** Idempotent on record.ref. `durable` says whether the record now survives a process restart. */
  create(record: EnquiryRecord): Promise<Result<{ id: string; durable: boolean }, RepoError>>;
  updateDelivery(ref: EnquiryRef, delivery: DeliveryReport): Promise<Result<void, RepoError>>;
}
export type RepoError = { kind: 'unavailable' | 'rejected' | 'timeout'; code?: string };

// src/lib/adapters/noop/noop-enquiry-repository.ts  (Phase 1 binding in container.ts)
export class NoOpEnquiryRepository implements EnquiryRepository {
  async create(record: EnquiryRecord) { return { ok: true, value: { id: record.ref, durable: false } } as const; }
  async updateDelivery() { return { ok: true, value: undefined } as const; }
}
// Phase 2 adds a separate read/admin port (EnquiryAdminRepository: list, updateStatus, erase) for the dashboard.
// The write port above does not change. See docs/07.

// src/lib/ports/notification-gateway.ts
export type Channel = 'email' | 'whatsapp';
export type OutboundMessage =
  | { channel: 'email'; to: readonly string[]; bcc?: readonly string[]; template: 'admin-enquiry' | 'customer-ack'; data: EmailTemplateData; idempotencyKey: string }
  | { channel: 'whatsapp'; toE164: E164; template: 'admin_new_enquiry_v1' | 'customer_enquiry_ack_v1'; params: readonly WhatsAppParam[]; idempotencyKey: string };
export type DeliveryOutcome =
  | { state: 'accepted'; providerMessageId: string; at: string }
  | { state: 'failed'; errorCode: string; retryable: boolean; at: string }
  | { state: 'skipped'; reason: SkipReason; at: string };
export interface NotificationGateway<C extends Channel = Channel> {
  readonly channel: C;
  send(message: Extract<OutboundMessage, { channel: C }>, signal: AbortSignal): Promise<DeliveryOutcome>; // never throws
}

// supporting ports
export interface RateLimiter { check(key: string, policy: RatePolicy): Promise<{ allowed: boolean; retryAfterS: number; degraded: boolean }>; }
export interface KeyValueStore { setIfAbsent(key: string, value: string, ttlS: number): Promise<boolean | 'degraded'>; get(key: string): Promise<string | null>; incr(key: string, ttlS: number): Promise<number | 'degraded'>; }
export interface CaptchaVerifier { verify(token: string, ctx: { action: string; remoteIpHash: string }): Promise<'verified' | 'invalid' | 'unverified_outage' | 'test'>; }
```

`bcc` is set only on the `admin-enquiry` email, from `ADMIN_ARCHIVE_EMAIL`. It is never set on customer emails.

### 4.1 `EnquiryRecord` (canonical, vendor-neutral, `src/lib/domain/enquiry/record.ts`)

```ts
export interface EnquiryRecord {
  ref: EnquiryRef;                         // TEN-YYMMDD-XXXXX
  service: ServiceKey;
  submittedAt: string;                     // ISO UTC
  customer: {
    fullName: string; phoneE164: E164; phoneCountry: string; email?: string;
    preferredContact: 'call' | 'whatsapp' | 'email'; preferredLanguage: 'en' | 'te' | 'hi' | 'ur';
    residency: { kind: 'india'; district: string } | { kind: 'abroad'; country: string; timeZone: string; callbackWindowIst: string };
  };
  summary: readonly { label: string; value: string }[];   // human-readable lines (email body, 503 summary)
  payload: EnquiryRequest['details'];                     // parsed union member
  consent: { accepted: true; timestamp: string; policyVersion: string; noticeTextSha256: string;
             whatsappOptIn: boolean; bciAcknowledged: boolean };
  source: { path: string; utmSource?: string; utmMedium?: string; utmCampaign?: string };
  turnstile: 'verified' | 'unverified_outage' | 'test';
  schemaVersion: 1;
}
export type DeliveryReport = Record<'adminEmail' | 'adminWhatsApp' | 'customerEmail' | 'customerWhatsApp', DeliveryOutcome>;
```

In Phase 1 the record is rendered into the admin email (the full record, including consent proof) and the archive BCC. The admin WhatsApp alert carries a 6-field subset. Phase 2's PostgreSQL table maps 1:1 to this interface (docs/07 §5).

---

## 5. Enquiry request contract (shared client and server)

### 5.1 Envelope (every service)

```ts
// src/lib/domain/enquiry/schema.ts
const Text = (min: number, max: number) => z.string().transform(sanitizeText).pipe(z.string().min(min).max(max));
const PersonName = Text(2, 80).refine(noDigitsOrUrls, 'errors.name.invalid');

export const PhoneInput = z.strictObject({ country: z.enum(PHONE_COUNTRIES), national: z.string().max(20) })
  .transform(toE164OrIssue);                         // libphonenumber; issue key 'errors.phone.invalid'; output { e164, country, isMobile }

export const Contact = z.strictObject({
  fullName: PersonName,
  phone: PhoneInput,
  email: z.email().max(120).optional(),
  preferredContact: z.enum(['call', 'whatsapp', 'email']),
  preferredLanguage: z.enum(['en', 'te', 'hi', 'ur']),
  residency: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('india'), district: z.enum(TELANGANA_DISTRICTS_PLUS_OTHER) }),   // 33 districts + 'outside_telangana'
    z.strictObject({ kind: z.literal('abroad'), country: z.enum(ISO_COUNTRIES), timeZone: z.string().max(64),
                     callbackWindowIst: z.enum(['07-10', '10-13', '13-16', '16-19', '19-22']) }),
  ]),
}).superRefine((c, ctx) => {
  if (c.preferredContact === 'email' && !c.email) ctx.addIssue({ code: 'custom', path: ['email'], message: 'errors.email.requiredForPreference' });
});

export const Consent = z.strictObject({
  privacyNotice: z.literal(true, { error: 'errors.consent.required' }),
  whatsappUpdates: z.boolean(),
  policyVersion: z.literal(PRIVACY_POLICY_VERSION, { error: 'errors.policy.outdated' }),   // stale tab → "please reload"
});

export const SubmissionMeta = z.strictObject({
  idempotencyKey: z.uuid(),
  turnstileToken: z.string().min(10).max(2048),
  hp: z.string().max(0),                              // honeypot "website" field; must stay empty
  elapsedMs: z.number().int().nonnegative().max(86_400_000),
  sourcePath: z.string().max(200).regex(/^\/[a-z0-9/-]*$/),
  utm: z.strictObject({ source: Text(0, 40).optional(), medium: Text(0, 40).optional(), campaign: Text(0, 60).optional() }).optional(),
});

const envelope = { contact: Contact, consent: Consent, meta: SubmissionMeta } as const;
```

### 5.2 Discriminated union over the 8 services

```ts
export const EnquiryRequest = z.discriminatedUnion('service', [
  z.strictObject({ service: z.literal('e-bond-paper'),        ...envelope, details: EBondDetails }),
  z.strictObject({ service: z.literal('notarise-now'),        ...envelope, details: NotariseDetails }),
  z.strictObject({ service: z.literal('document-drafting'),   ...envelope, details: DraftingDetails }),
  z.strictObject({ service: z.literal('affidavit'),           ...envelope, details: AffidavitDetails }),
  z.strictObject({ service: z.literal('meeseva-application'), ...envelope, details: MeeSevaDetails }),
  z.strictObject({ service: z.literal('legal-suggestion'),    ...envelope, details: LegalSuggestionDetails }),
  z.strictObject({ service: z.literal('hire-an-advocate'),    ...envelope, details: HireAdvocateDetails }),
  z.strictObject({ service: z.literal('advocate-notice'),     ...envelope, details: AdvocateNoticeDetails }),
]);
export type EnquiryRequest = z.infer<typeof EnquiryRequest>;
```

### 5.3 Per-service `details`

```ts
// 1 ── e-bond-paper (mirrors the R&S "Sale of Stamps" vendor screen; see §8)
const Relation = z.enum(['son_of', 'daughter_of', 'wife_of', 'husband_of', 'care_of']);
// Client request 2026-12: asked first on e-bond-paper, notarise-now, document-drafting, affidavit,
// meeseva-application and pan-card. The name is contact.fullName; the address is one free-text box
// (it replaced PostalAddress: line1, villageTown, mandal, district, state, pin).
const Applicant = z.strictObject({
  relation: Relation,
  relativeName: PersonName,
  gender: z.enum(['male', 'female', 'other']),
  address: Text(10, 300),
});
const PurchaseFor = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('self') }),
  z.strictObject({ kind: z.literal('another_individual'), whomName: PersonName, whomAddress: Text(10, 240) }),
  z.strictObject({ kind: z.literal('organisation'), organisationName: Text(2, 120), representativeName: PersonName,
                   representativeDesignation: Text(2, 60), organisationAddress: Text(10, 240) }),
]);
export const EBondDetails = z.strictObject({
  purchaseFor: PurchaseFor,
  applicant: Applicant, // also the first key of the notarise, drafting, affidavit, MeeSeva and PAN details
  stamp: z.strictObject({
    category: z.enum(STAMP_CATEGORY_IDS),                       // 'non-judicial' | 'judicial' | 'special-adhesive' (labels: Non-Judicial Stamp / Judicial Stamp / Special Adhesive Stamp)
    denomination: z.discriminatedUnion('kind', [                // owner-confirmed portal options (T2.1)
      z.strictObject({ kind: z.literal('preset'), id: z.enum(DENOMINATION_IDS) }),               // 6 presets: inr-10, 20, 50, 100, 500, 1000
      z.strictObject({ kind: z.literal('other'), amountInr: z.number().int().min(10).max(1_000) }), // portal "Other": manual amount (client, 10 to 1,000)
      z.strictObject({ kind: z.literal('help_me_decide') }),
    ]),
    quantity: z.number().int().min(1).max(9_999), // no visible upper limit; sanity cap only
    documentType: z.strictObject({ catalogueId: CatalogueIdSchema.optional(), label: Text(2, 80).optional() }).optional(), // optional (client)
    purpose: Text(10, 500).optional(), // optional (client)
    placeOfUse: z.strictObject({ state: z.enum(INDIAN_STATES_AND_UTS), district: Text(2, 60) }),
  }),
  collection: z.enum(['in_person_office', 'authorised_person']),
  declarationAccepted: z.literal(true, { error: 'errors.declaration.required' }),
});

// 2 ── notarise-now (in-person only)
export const NotariseDetails = z.strictObject({
  documentKind: z.enum(['affidavit', 'agreement', 'declaration', 'true_copy_attestation', 'power_of_attorney', 'other']),
  documentStatus: z.enum(['ready_printed', 'need_drafting', 'need_stamp_paper']),
  signatories: z.number().int().min(1).max(10),
  preferredDate: z.iso.date().refine(isWorkingDayWithin60DaysIST, 'errors.date.workingDay'),
  preferredSlot: z.enum(['10-12', '12-14', '14-16', '16-19']),
  notes: Text(0, 500).optional(),
});   // UI: if contact.residency.kind === 'abroad', show NRI execution guidance instead of a date picker (date becomes optional)

// 3 ── document-drafting (deeds, agreements, NRI titles)
export const DraftingDetails = z.strictObject({
  catalogueItemId: CatalogueIdSchema.refine(isKind(['deed', 'agreement', 'nri'])).optional(),
  customTitle: Text(3, 80).optional(),
  // Client request 2026-12: one entry per party, shown after the contact full name. No Aadhaar or other
  // ID numbers (option A): those are taken on the call or at signing.
  parties: z.array(z.strictObject({ fullName: PersonName, relation: Relation, relativeName: PersonName,
    age: z.number().int().min(1).max(120), address: Text(10, 240) })).min(2).max(10),
  involvesImmovableProperty: z.boolean(),
  propertyDistrict: Text(2, 60).optional(),
  briefFacts: Text(10, 1000),
  needs: z.strictObject({ stampPaper: z.boolean(), notarisation: z.boolean(), registrationGuidance: z.boolean() }),
}).refine((d) => d.catalogueItemId || d.customTitle, { path: ['customTitle'], message: 'errors.document.titleRequired' });

// 4 ── affidavit
export const AffidavitDetails = z.strictObject({
  catalogueItemId: CatalogueIdSchema.refine(isKind(['affidavit'])).optional(),
  customTitle: Text(3, 80).optional(),
  // receivingAuthority and needStampPaper removed (client request 2026-12)
  purpose: Text(10, 500),
  deponentIsApplicant: z.boolean(),
  executionPlace: z.enum(['office_india', 'abroad_consulate', 'abroad_notary_apostille', 'not_sure']),
  denomination: z.enum(DENOMINATION_IDS), // 'Affidavit Denomination', Rs. 10 to Rs. 1,000 (client request 2026-12)
}).refine((d) => d.catalogueItemId || d.customTitle, { path: ['customTitle'], message: 'errors.document.titleRequired' });

// 5 ── meeseva-application (checklist gate)
export const MeeSevaDetails = z.strictObject({
  departmentId: z.enum(MEESEVA_DEPARTMENT_IDS),
  serviceId: z.string().max(80),
  checklist: z.record(z.string().max(80), z.enum(['have', 'need_help'])),
  fscNumber: Text(4, 30).optional(), // Food Security Card number; replaces preferredVisit (client request 2026-12)
  notes: Text(0, 500).optional(),
}).superRefine(checklistCoversEveryItemOfService);   // every item of departments[departmentId].services[serviceId] answered; no extras

// 6 ── legal-suggestion
const IssueArea = z.enum(['property_land', 'family_matrimonial', 'tenancy_rent', 'money_recovery_cheque', 'consumer',
  'employment_service', 'documents_registration', 'succession_inheritance', 'criminal_procedure_info', 'nri_matters', 'other']);
export const LegalSuggestionDetails = z.strictObject({
  bciAcknowledged: z.literal(true),
  issueArea: IssueArea,
  briefFacts: Text(20, 1500),
  urgency: z.enum(['routine', 'within_week', 'deadline_soon']),
  deadlineDate: z.iso.date().optional(),
  consultationMode: z.enum(['in_person', 'phone', 'video']),
});

// 7 ── hire-an-advocate
export const HireAdvocateDetails = z.strictObject({
  bciAcknowledged: z.literal(true),
  practiceArea: IssueArea,
  matterStage: z.enum(['pre_litigation', 'case_filed', 'appeal', 'documentation_only']),
  forum: z.enum(['district_court', 'high_court_telangana', 'consumer_commission', 'revenue_authority', 'tribunal', 'not_sure']),
  courtLocation: Text(2, 80).optional(),
  caseNumber: Text(2, 40).optional(),
  briefFacts: Text(20, 1500),
  consultationMode: z.enum(['in_person', 'phone', 'video']),
  languages: z.array(z.enum(['en', 'te', 'hi', 'ur'])).min(1).max(4),
});

// 8 ── advocate-notice (nested discriminated union)
export const AdvocateNoticeDetails = z.strictObject({
  bciAcknowledged: z.literal(true),
  advocateReviewAcknowledged: z.literal(true),      // "issued only after an advocate reviews and I approve the final text"
  // Client request 2026-12: same party shape as document drafting; they replace the contact full name on this
  // form (contact.fullName = parties[0].fullName). A legal notice needs 2 parties, a public notice 1.
  parties: z.array(DraftingParty).min(1).max(10),
  notice: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('legal_notice'),
      topic: z.enum(['money_recovery', 'cheque_dishonour', 'tenancy_eviction', 'consumer_complaint', 'breach_of_contract', 'property_dispute', 'other']),
      recipientType: z.enum(['individual', 'business', 'government_body']),
      recipientCity: Text(2, 60),
      eventDate: z.iso.date().optional(),
      bankReturnMemoDate: z.iso.date().optional(),  // shown only for cheque_dishonour
      amountInr: z.number().int().min(1).max(100_000_000).optional(),
      briefFacts: Text(20, 1500) }),
    z.strictObject({ kind: z.literal('public_notice'),
      topic: z.enum(['name_change', 'lost_document', 'property_title_objection', 'partnership_change', 'other']),
      publication: z.enum(['telugu_daily', 'english_daily', 'both', 'advise_me']),
      district: Text(2, 60),
      briefFacts: Text(20, 1000) }),
  ]),
});
```

### 5.4 Server responses

```ts
type EnquiryResponse =
  | { ok: true;  state: 'accepted' | 'duplicate'; ref: EnquiryRef }                                    // 200
  | { ok: false; state: 'invalid'; fieldErrors: Record<string, string[]> }                              // 422
  | { ok: false; state: 'forbidden' }                                                                   // 403 (Turnstile/origin)
  | { ok: false; state: 'throttled'; retryAfterS: number; summary: string }                             // 429
  | { ok: false; state: 'not_delivered'; ref: EnquiryRef; persisted: boolean; summary: string };      // 503 (persisted is always false in Phase 1)
```

`summary` is plain text built by `summary.ts`: one `Label: value` per line, at most 3,000 chars, no HTML.

---

## 6. Catalogue data model (static)

```ts
// src/data/catalogue/types.ts
export type CatalogueKind = 'affidavit' | 'deed' | 'agreement' | 'nri';
export interface CatalogueCategory {
  id: string;                 // 'aff-identity'
  kind: CatalogueKind;
  slug: string;               // URL segment: 'identity-name-civil-status'
  title: string;              // from the source PDF heading
  intro: string;              // 40–80 words, original copy (SEO + context)
  order: number;
}
export type ExecutionHint = 'stamp_paper' | 'notary' | 'registration_likely' | 'consular_or_apostille'
                          | 'court_format' | 'self_declaration_may_suffice' | 'prescribed_form_first';
export interface CatalogueItem {
  id: string;                 // permanent: '<kindPrefix>-<categoryShort>-<slugified-title>'
  kind: CatalogueKind;
  categoryId: string;
  title: string;              // verbatim from source list
  aliases: readonly string[]; // search synonyms ('one and same', 'alias')
  caveat?: string;            // e.g. 'Not a substitute for a caste certificate' (verbatim qualifiers from the source)
  nriRelevant: boolean;
  hints: readonly ExecutionHint[];
  serviceKey: 'affidavit' | 'document-drafting';
}
```

Coverage (enforced by `scripts/check-catalogue.ts`; the build fails if any minimum is missed):

| Kind | URL segment | Categories | Minimum items | Source |
|---|---|---|---|---|
| affidavit | `affidavits` | 14: identity & civil status · birth/death/family/marriage · property/land/inheritance · education · employment & pension · income/residence/welfare · banking & insurance · passport/visa/immigration · NRI & consular · business & tax · police/lost documents · court & litigation · health & disability · housing/utilities/local bodies | **300** | Affidavit Master Catalogue §1–14 |
| deed | `deeds` | 5: property & land · power of attorney · partnership & business · family & succession · financial & security bonds | combined with agreements **≥ 150** | Deed & Agreement List §1 A–E |
| agreement | `agreements` | 10: property · rental & lease · loan & financial · partnership & business · employment & service · family & marriage · education · agricultural & rural · vehicle & movables · IP & digital | (see above) | §2 A–J |
| nri | `nri` | 1: NRI deeds & agreements | **exactly 20** | §3 |

That gives 30 category hub pages. Data-entry notes: text extraction of the Deed list dropped a few lines (POA item 1, and the numbering gaps at Rental #13, Business #14 and Employment #18). Re-key those from the PDF on Day 3. Wills and Codicils are listed for drafting only. Copy must say they need no stamp duty and that registration is optional, subject to counsel review.

Item rules: every affidavit item whose source carries a qualifier, such as "(not a substitute for …)" or "where accepted", keeps that qualifier in `caveat`. The UI renders it visibly, never in a tooltip.

---

## 7. MeeSeva directory (static)

```ts
// src/data/meeseva/types.ts
export interface MeeSevaDepartment { id: MeeSevaDepartmentId; title: string; slug: string; intro: string; order: number; services: readonly MeeSevaService[]; }
export interface MeeSevaService { id: string; title: string; checklist: readonly ChecklistItem[]; notes?: readonly string[]; }
export interface ChecklistItem {
  id: string;                         // 'rev-income-aadhaar'
  label: string;                      // 'Aadhaar or other accepted ID'
  necessity: 'usually' | 'if_applicable';
  bringOriginal: boolean;
  identityDocument: boolean;          // true → UI shows "Bring it to the office. Do not send it online."
}
export const MEESEVA_REVIEWED_ON = '2026-12-14';   // shown on every page: "Checklist last reviewed 14 Dec 2026"
```

| # | `id` / slug | Department (display) | Source section | Example services |
|---|---|---|---|---|
| 1 | `revenue` | Revenue: Certificates & Land Records | §2 | Income, Caste, Integrated, Residence, Family Member, EWS, OBC-NCL, Late Birth/Death, Mutation/ROR/Passbook, Pahani correction, NALA, EC, Certified copy |
| 2 | `civil-supplies` | Civil Supplies: Ration Card & Gas | §3 | New FSC, corrections, add/delete member, transfer, head change, surrender, new gas connection |
| 3 | `municipal-administration` | Municipal Administration (GHMC / CDMA) | §4 | Birth/Death certificate and corrections, Trade licence, Building permission, Water connection, Title transfer/assessment, No dues |
| 4 | `registration-stamps` | Registration & Stamps | §5 | EC, Certified copy, Firm registration/alteration, Society registration, Marriage certificate, Slot booking |
| 5 | `election` | Election & Voter Services | §6 | Form 6, Form 8, EPIC status |
| 6 | `education-employment` | Education, Employment & Scholarships | §7 | Duplicate memo/recounting/migration, Age certificate, Employment exchange, Scholarship/ePASS |
| 7 | `utilities` | Electricity & Water Utilities | §8 | New connection, name/load/category change, water enhancement, disconnection |
| 8 | `police` | Police Services | §9 (part) | Character/antecedent certificate, Lost documents, Event bandobust |
| 9 | `labour-industries-other` | Labour, Industries, Transport, Health & Other | §9 (rest) | Shop & Establishment, Labour change, Industry incentives, Mining permissions, DL/LL/RC abstract, Aarogyasri, SADAREM, Temple seva |

The Police split from section 9 to reach 9 departments needs **owner confirmation**. Every MeeSeva page carries the static note: "Requirements can change by service and district. The live MeeSeva application screen is final. We help you prepare; applications are filed through official MeeSeva channels and government fees are paid to the department."

---

## 8. Stamp portal form mapping (`e-bond-paper`)

Source: a photo of `registration.telangana.gov.in` → "Sale of Stamps (New Changes)" vendor screen, plus the owner's e-Stamp form guide.

| Portal field (vendor screen) | Required on portal | Website field (`EBondDetails` / `Contact`) | Notes |
|---|---|---|---|
| Applicant Name | ✓ | `contact.fullName` | |
| Gender | ✓ | `applicant.gender` (Male / Female / Other) | Mirrors portal options |
| Relation | ✓ | `applicant.relation` | S/o, D/o, W/o, H/o, C/o |
| Father/Husband Name | ✓ | `applicant.relativeName` | |
| Mobile Number | ✓ | `contact.phone` → E.164 | Portal expects a 10-digit Indian number. NRIs are re-keyed by the vendor |
| Email Id | – | `contact.email` | |
| Address | ✓ | `applicant.address` (structured) | Joined to one line for the portal |
| For Whom | ✓ | `purchaseFor.kind` | Self / Another individual / Organisation |
| Whom Name | ✓ | self → `contact.fullName`; other → `whomName`; organisation → `organisationName` | Auto-filled for "self" |
| Whom Address | ✓ | self → applicant address; other → `whomAddress`; organisation → `organisationAddress` | |
| Category | ✓ | `stamp.category` | Owner-confirmed labels: Non-Judicial Stamp, Judicial Stamp, Special Adhesive Stamp |
| Denomination | ✓ | `stamp.denomination` | Presets ₹10, ₹20, ₹50, ₹100, ₹500, ₹1,000 (`DENOMINATION_IDS`). "Other" shows a manual amount input (`amountInr`, whole rupees, ₹10 to ₹1,000). Or "Help me decide" |
| Series | ✓ | — **vendor only** | Assigned from vendor stock |
| Quantity | ✓ | `stamp.quantity` (1 or more; 9,999 sanity cap, not shown) | |
| From / To Sl. No. | auto | — vendor only | The portal note says serials are auto-assigned from stock order |
| Bundles / Sheets / Labels | auto | — vendor only | |
| Amount (INR) | auto | Shown as "Government stamp value = denomination × quantity" | Face value (preset face value, or `amountInr` for "Other") x quantity. No mark-up (docs/05 §4) |
| — | — | `stamp.documentType`, `stamp.purpose`, `stamp.placeOfUse` | From the form guide. Document type and purpose are optional (client request); place of use is required |
| — | — | `collection`, `declarationAccepted` | Collection in person. Declaration text in docs/05 |

The form guide's "upload supporting documents" step is **removed** in Phase 1 (ADR-08). It is replaced by "Bring these originals when you collect".
