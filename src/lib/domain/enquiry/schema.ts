import { z } from "zod";
import { CATALOGUE_ITEM_IDS, kindOfItem } from "@/data/catalogue";
import type { CatalogueKind } from "@/data/catalogue/types";
import { ISO_COUNTRIES, PHONE_COUNTRIES } from "@/data/geo/countries";
import { INDIAN_STATES_AND_UTS } from "@/data/geo/indian-states";
import { TELANGANA_DISTRICTS_PLUS_OTHER } from "@/data/geo/telangana-districts";
import { MEESEVA_DEPARTMENT_IDS, getDepartment, type MeeSevaDepartmentId } from "@/data/meeseva/departments";
import { DENOMINATION_IDS } from "@/data/stamp/denominations";
import { STAMP_CATEGORY_IDS } from "@/data/stamp/categories";
import { PRIVACY_POLICY_VERSION } from "@/content/en/legal/versions";
import { normalisePhone } from "@/lib/phone";
import type { ErrorKey } from "./error-keys";
import { isEnquiryRef, type EnquiryRef } from "./reference";
import { findGovernmentId, sanitizeText, type SanitizeOptions } from "./sanitize";

// Enquiry request contract (docs/03 A5), shared by the client forms and POST /api/enquiry. The
// server is authoritative and re-parses everything.
//
// Rules for this file:
// - Every message is an `ErrorKey` (error-keys.ts), never an English string. Each schema node
//   carries its own message, because Zod's default messages are English.
// - Every object is strict: an unknown key is rejected with 'errors.field.unknown'.
// - Client-safe: no `server-only`, no Node built-ins, no `libphonenumber-js/max`.

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

const msg = <K extends ErrorKey>(key: K): { readonly error: K } => ({ error: key });

/** A missing value (undefined) is 'required'; anything else that does not fit is 'invalid'. */
const genericKey = (issue: { readonly input?: unknown }): ErrorKey =>
  issue.input === undefined ? "errors.field.required" : "errors.field.invalid";
const INVALID = { error: genericKey } as const;

/** Strict object: an unknown key gives 'errors.field.unknown', otherwise the generic key. */
const obj = <T extends z.core.$ZodShape>(shape: T) =>
  z.strictObject(shape, {
    error: (issue): ErrorKey => (issue.code === "unrecognized_keys" ? "errors.field.unknown" : genericKey(issue)),
  });

const oneOf = <const T extends readonly [string, ...string[]]>(values: T) => z.enum(values, INVALID);
const bool = () => z.boolean(INVALID);
const isoDate = () => z.iso.date(msg("errors.date.invalid"));
const mustBeTrue = (key: ErrorKey) => z.literal(true, msg(key));
const integer = (min: number, max: number, key: ErrorKey = "errors.number.invalid") =>
  z.number(msg(key)).int(msg(key)).min(min, msg(key)).max(max, msg(key));

/**
 * Free text: sanitised first (docs/04 A6), then length-checked, then screened for Aadhaar-like and
 * PAN-like values (docs/05 A6.1). The raw length is capped before sanitising so a huge input is
 * refused cheaply.
 */
export const Text = (min: number, max: number, options?: SanitizeOptions) =>
  z
    .string(INVALID)
    .max(Math.max(max * 4, 64), msg("errors.text.tooLong"))
    .transform((value) => sanitizeText(value, options))
    .pipe(
      z
        .string()
        .min(min, msg("errors.text.tooShort"))
        .max(max, msg("errors.text.tooLong"))
        .refine((value) => findGovernmentId(value) === null, msg("errors.text.governmentId")),
    );

// Letters and marks of any script, ZWNJ/ZWJ for Indic conjuncts, and the punctuation names use.
const NAME_CHARACTERS = /^[\p{L}\p{M}\u200C\u200D .,'\u2019-]+$/u;
const LOOKS_LIKE_URL = /www\.|https?|\b[\p{L}\d-]+\.(?:com|in|org|net|co|io|me)\b/iu;
const noDigitsOrUrls = (value: string) => NAME_CHARACTERS.test(value) && !LOOKS_LIKE_URL.test(value);

export const PersonName = Text(2, 80).refine(noDigitsOrUrls, msg("errors.name.invalid"));

/** A catalogue item ID. Must exist in the static catalogue. */
export const CatalogueIdSchema = z
  .string(INVALID)
  .max(120, msg("errors.catalogue.invalid"))
  .refine((id) => CATALOGUE_ITEM_IDS.has(id), msg("errors.catalogue.invalid"));

/** Predicate for `CatalogueIdSchema.refine(isKind([...]), ...)`: the item exists and is one of `kinds`. */
export const isKind =
  (kinds: readonly CatalogueKind[]) =>
  (id: string): boolean => {
    const kind = kindOfItem(id);
    return kind !== undefined && kinds.includes(kind);
  };

// ---------------------------------------------------------------------------------------------
// Envelope (docs/03 A5.1)
// ---------------------------------------------------------------------------------------------

/** `{ country, national }` in, `{ e164, country, isMobile }` out. A pasted `+<code>` wins. */
export const PhoneInput = obj({
  country: oneOf(PHONE_COUNTRIES),
  national: z.string(INVALID).max(20, msg("errors.phone.invalid")),
}).transform((value, ctx) => {
  const result = normalisePhone(value);
  if (!result.ok) {
    ctx.addIssue({ code: "custom", message: result.error, path: ["national"] });
    return z.NEVER;
  }
  return result.value;
});

const isKnownTimeZone = (value: string): boolean => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

export const Contact = obj({
  fullName: PersonName,
  phone: PhoneInput,
  email: z.email(msg("errors.email.invalid")).max(120, msg("errors.text.tooLong")).optional(),
  preferredContact: oneOf(["call", "whatsapp", "email"]),
  preferredLanguage: oneOf(["en", "te", "hi", "ur"]),
  residency: z.discriminatedUnion(
    "kind",
    [
      obj({ kind: z.literal("india"), district: oneOf(TELANGANA_DISTRICTS_PLUS_OTHER) }),
      obj({
        kind: z.literal("abroad"),
        country: oneOf(ISO_COUNTRIES),
        timeZone: z.string(INVALID).min(1, INVALID).max(64, INVALID).refine(isKnownTimeZone, INVALID),
        callbackWindowIst: oneOf(["07-10", "10-13", "13-16", "16-19", "19-22"]),
      }),
    ],
    INVALID,
  ),
}).superRefine((contact, ctx) => {
  if (contact.preferredContact === "email" && !contact.email) {
    ctx.addIssue({ code: "custom", path: ["email"], message: "errors.email.requiredForPreference" satisfies ErrorKey });
  }
});

export const Consent = obj({
  privacyNotice: mustBeTrue("errors.consent.required"),
  whatsappUpdates: bool(),
  // A form loaded before the privacy notice changed carries the old version: ask the user to reload.
  policyVersion: z.literal(PRIVACY_POLICY_VERSION, msg("errors.policy.outdated")),
});

const SUBMISSION = msg("errors.submission.invalid");

export const SubmissionMeta = obj({
  idempotencyKey: z.uuid(SUBMISSION),
  turnstileToken: z.string(SUBMISSION).min(10, SUBMISSION).max(2048, SUBMISSION),
  // Honeypot "website" field: a person never sees it, so it must stay empty.
  hp: z.string(SUBMISSION).max(0, SUBMISSION),
  elapsedMs: integer(0, 86_400_000, "errors.submission.invalid"),
  sourcePath: z.string(SUBMISSION).max(200, SUBMISSION).regex(/^\/[a-z0-9/-]*$/, SUBMISSION),
  utm: obj({
    source: Text(0, 40).optional(),
    medium: Text(0, 40).optional(),
    campaign: Text(0, 60).optional(),
  }).optional(),
});

const envelope = { contact: Contact, consent: Consent, meta: SubmissionMeta } as const;

// ---------------------------------------------------------------------------------------------
// 1. e-bond-paper (docs/03 A5.3 #1). Mirrors the Telangana Registration & Stamps "Sale of Stamps"
//    vendor screen.
// ---------------------------------------------------------------------------------------------

export const Relation = oneOf(["son_of", "daughter_of", "wife_of", "husband_of", "care_of"]);

export const PostalAddress = obj({
  line1: Text(3, 120),
  villageTown: Text(2, 60),
  mandal: Text(2, 60).optional(),
  district: Text(2, 60),
  state: oneOf(INDIAN_STATES_AND_UTS),
  pin: z.string(msg("errors.pin.invalid")).regex(/^[1-9]\d{5}$/, msg("errors.pin.invalid")),
});

export const PurchaseFor = z.discriminatedUnion(
  "kind",
  [
    obj({ kind: z.literal("self") }),
    obj({ kind: z.literal("another_individual"), whomName: PersonName, whomAddress: Text(10, 240) }),
    obj({
      kind: z.literal("organisation"),
      organisationName: Text(2, 120),
      representativeName: PersonName,
      representativeDesignation: Text(2, 60),
      organisationAddress: Text(10, 240),
    }),
  ],
  INVALID,
);

/** Owner-confirmed portal options (T2.1): six presets, a manual "Other" amount, or "help me decide". */
export const StampDenomination = z.discriminatedUnion(
  "kind",
  [
    obj({ kind: z.literal("preset"), id: oneOf(DENOMINATION_IDS) }),
    obj({ kind: z.literal("other"), amountInr: integer(10, 500_000, "errors.amount.invalid") }),
    obj({ kind: z.literal("help_me_decide") }),
  ],
  INVALID,
);

/** How the stamp paper reaches the purchaser. `courier_speed_post` first: it is the default for remote customers. */
export const COLLECTION_METHODS = ["courier_speed_post", "in_person_office", "authorised_person"] as const;
export type CollectionMethod = (typeof COLLECTION_METHODS)[number];

export const EBondDetails = obj({
  purchaseFor: PurchaseFor,
  applicant: obj({
    gender: oneOf(["male", "female", "other"]),
    relation: Relation,
    relativeName: PersonName,
    address: PostalAddress,
  }),
  stamp: obj({
    category: oneOf(STAMP_CATEGORY_IDS),
    denomination: StampDenomination,
    quantity: integer(1, 10, "errors.quantity.invalid"),
    documentType: obj({ catalogueId: CatalogueIdSchema.optional(), label: Text(2, 80) }),
    purpose: Text(10, 500, { multiline: true }),
    placeOfUse: obj({ state: oneOf(INDIAN_STATES_AND_UTS), district: Text(2, 60) }),
  }),
  // Doorstep delivery is the primary option (docs/11 positioning note); collection stays available.
  collection: oneOf(COLLECTION_METHODS),
  declarationAccepted: mustBeTrue("errors.declaration.required"),
});

// ---------------------------------------------------------------------------------------------
// 2. notarise-now: in person only (docs/03 A5.3 #2)
// ---------------------------------------------------------------------------------------------

const DAY_MS = 86_400_000;
const IST_OFFSET_MS = 330 * 60_000;

/**
 * A calendar date (YYYY-MM-DD) that is Monday to Saturday and falls from today to 60 days ahead,
 * counted on the Asia/Kolkata calendar (the office is closed on Sundays, docs/05). Public holidays
 * are not modelled: the office confirms the slot by phone.
 */
export function isWorkingDayWithin60DaysIST(date: string, now: Date = new Date()): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return false;
  const requested = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const today = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate());
  const daysAhead = (requested - today) / DAY_MS;
  return daysAhead >= 0 && daysAhead <= 60 && new Date(requested).getUTCDay() !== 0;
}

export const NotariseDetails = obj({
  documentKind: oneOf(["affidavit", "agreement", "declaration", "true_copy_attestation", "power_of_attorney", "other"]),
  documentStatus: oneOf(["ready_printed", "need_drafting", "need_stamp_paper"]),
  signatories: integer(1, 10),
  // Required for a person in India, optional for an NRI (who is called back in their IST window).
  // The residency rule lives on the `notarise-now` member of `EnquiryRequest`, which sees `contact`.
  // A date and a slot always come as a pair.
  preferredDate: isoDate().refine((date) => isWorkingDayWithin60DaysIST(date), msg("errors.date.workingDay")).optional(),
  preferredSlot: oneOf(["10-12", "12-14", "14-16", "16-19"]).optional(),
  notes: Text(0, 500, { multiline: true }).optional(),
});

// ---------------------------------------------------------------------------------------------
// 3. document-drafting and 4. affidavit (docs/03 A5.3 #3, #4)
// ---------------------------------------------------------------------------------------------

const hasTitle = (d: { catalogueItemId?: string | undefined; customTitle?: string | undefined }) =>
  Boolean(d.catalogueItemId || d.customTitle);
const titleRequired = { path: ["customTitle"], error: "errors.document.titleRequired" satisfies ErrorKey };

export const DraftingDetails = obj({
  catalogueItemId: CatalogueIdSchema.refine(isKind(["deed", "agreement", "nri"]), msg("errors.catalogue.invalid")).optional(),
  customTitle: Text(3, 80).optional(),
  partiesCount: integer(1, 20),
  involvesImmovableProperty: bool(),
  propertyDistrict: Text(2, 60).optional(),
  briefFacts: Text(10, 1000, { multiline: true }),
  needs: obj({ stampPaper: bool(), notarisation: bool(), registrationGuidance: bool() }),
}).refine(hasTitle, titleRequired);

export const AffidavitDetails = obj({
  catalogueItemId: CatalogueIdSchema.refine(isKind(["affidavit"]), msg("errors.catalogue.invalid")).optional(),
  customTitle: Text(3, 80).optional(),
  receivingAuthority: Text(2, 120),
  purpose: Text(10, 500, { multiline: true }),
  deponentIsApplicant: bool(),
  executionPlace: oneOf(["office_india", "abroad_consulate", "abroad_notary_apostille", "not_sure"]),
  needStampPaper: bool(),
}).refine(hasTitle, titleRequired);

// ---------------------------------------------------------------------------------------------
// 5. meeseva-application: checklist gate (docs/03 A5.3 #5)
// ---------------------------------------------------------------------------------------------

interface MeeSevaChecklistInput {
  readonly departmentId: MeeSevaDepartmentId;
  readonly serviceId: string;
  readonly checklist: Readonly<Record<string, "have" | "need_help">>;
}

/**
 * Every checklist item of `departments[departmentId].services[serviceId]` must be answered, and no
 * other keys may be present. A missing answer is reported on `checklist.<itemId>` so the form can
 * mark that item; an unknown service is reported on `serviceId`.
 */
export function checklistCoversEveryItemOfService(details: MeeSevaChecklistInput, ctx: z.RefinementCtx): void {
  const service = getDepartment(details.departmentId)?.services.find((s) => s.id === details.serviceId);
  if (!service) {
    ctx.addIssue({ code: "custom", path: ["serviceId"], message: "errors.field.invalid" satisfies ErrorKey });
    return;
  }
  const expected = new Set(service.checklist.map((item) => item.id));
  const answered = new Set(Object.keys(details.checklist));
  for (const id of expected) {
    if (!answered.has(id)) {
      ctx.addIssue({ code: "custom", path: ["checklist", id], message: "errors.checklist.incomplete" satisfies ErrorKey });
    }
  }
  for (const id of answered) {
    if (!expected.has(id)) {
      ctx.addIssue({ code: "custom", path: ["checklist", id], message: "errors.checklist.unknownItem" satisfies ErrorKey });
    }
  }
}

export const MeeSevaDetails = obj({
  departmentId: oneOf(MEESEVA_DEPARTMENT_IDS),
  serviceId: z.string(INVALID).max(80, INVALID),
  checklist: z.record(z.string(INVALID).max(80, INVALID), oneOf(["have", "need_help"]), INVALID),
  preferredVisit: oneOf(["visit_office", "callback_first"]),
  notes: Text(0, 500, { multiline: true }).optional(),
}).superRefine(checklistCoversEveryItemOfService);

// ---------------------------------------------------------------------------------------------
// 6 to 8. Advocate services (docs/03 A5.3 #6 to #8). Each needs the BCI acknowledgement.
// ---------------------------------------------------------------------------------------------

export const IssueArea = oneOf([
  "property_land",
  "family_matrimonial",
  "tenancy_rent",
  "money_recovery_cheque",
  "consumer",
  "employment_service",
  "documents_registration",
  "succession_inheritance",
  "criminal_procedure_info",
  "nri_matters",
  "other",
]);

const consultationMode = () => oneOf(["in_person", "phone", "video"]);

export const LegalSuggestionDetails = obj({
  bciAcknowledged: mustBeTrue("errors.bci.required"),
  issueArea: IssueArea,
  briefFacts: Text(20, 1500, { multiline: true }),
  urgency: oneOf(["routine", "within_week", "deadline_soon"]),
  deadlineDate: isoDate().optional(),
  consultationMode: consultationMode(),
});

export const HireAdvocateDetails = obj({
  bciAcknowledged: mustBeTrue("errors.bci.required"),
  practiceArea: IssueArea,
  matterStage: oneOf(["pre_litigation", "case_filed", "appeal", "documentation_only"]),
  forum: oneOf(["district_court", "high_court_telangana", "consumer_commission", "revenue_authority", "tribunal", "not_sure"]),
  courtLocation: Text(2, 80).optional(),
  caseNumber: Text(2, 40).optional(),
  briefFacts: Text(20, 1500, { multiline: true }),
  consultationMode: consultationMode(),
  languages: z.array(oneOf(["en", "te", "hi", "ur"]), INVALID).min(1, INVALID).max(4, INVALID),
});

export const AdvocateNoticeDetails = obj({
  bciAcknowledged: mustBeTrue("errors.bci.required"),
  // "Issued only after an advocate reviews it and I approve the final text."
  advocateReviewAcknowledged: mustBeTrue("errors.advocateReview.required"),
  notice: z.discriminatedUnion(
    "kind",
    [
      obj({
        kind: z.literal("legal_notice"),
        topic: oneOf([
          "money_recovery",
          "cheque_dishonour",
          "tenancy_eviction",
          "consumer_complaint",
          "breach_of_contract",
          "property_dispute",
          "other",
        ]),
        recipientType: oneOf(["individual", "business", "government_body"]),
        recipientCity: Text(2, 60),
        eventDate: isoDate().optional(),
        bankReturnMemoDate: isoDate().optional(), // shown only for cheque_dishonour
        amountInr: integer(1, 100_000_000, "errors.amount.invalid").optional(),
        briefFacts: Text(20, 1500, { multiline: true }),
      }),
      obj({
        kind: z.literal("public_notice"),
        topic: oneOf(["name_change", "lost_document", "property_title_objection", "partnership_change", "other"]),
        publication: oneOf(["telugu_daily", "english_daily", "both", "advise_me"]),
        district: Text(2, 60),
        briefFacts: Text(20, 1000, { multiline: true }),
      }),
    ],
    INVALID,
  ),
});

// ---------------------------------------------------------------------------------------------
// 9. pan-card: NSDL (Protean) PAN support and guidance (owner request 2026-12). Only a new PAN or a
//    correction, for an individual or a business. Never a PAN, Aadhaar or OTP value: the free-text
//    notes reject PAN-like and Aadhaar-like values through `Text`, and no other field takes text.
// ---------------------------------------------------------------------------------------------

export const PAN_REQUEST_TYPES = ["new_pan", "correction"] as const;
export const PAN_APPLICANT_TYPES = ["individual", "business"] as const;
export const PAN_BUSINESS_TYPES = ["company", "firm_llp", "trust", "huf", "society_association", "other"] as const;
export const PAN_CORRECTION_FIELDS = [
  "name",
  "dob_or_registration",
  "fathers_name",
  "address",
  "photo_signature",
  "contact_details",
] as const;
/** Details that exist only on an individual's PAN record. */
export const PAN_INDIVIDUAL_ONLY_FIELDS = ["fathers_name", "photo_signature"] as const satisfies readonly (typeof PAN_CORRECTION_FIELDS)[number][];

interface PanCardInput {
  readonly requestType: (typeof PAN_REQUEST_TYPES)[number];
  readonly applicantType: (typeof PAN_APPLICANT_TYPES)[number];
  readonly businessType?: string | undefined;
  readonly detailsToCorrect?: readonly string[] | undefined;
}

/**
 * Cross-field rules: a business names its type (an individual sends none); a correction names at
 * least one detail (a new PAN sends none); a business cannot correct individual-only details.
 */
export function panCardRules(details: PanCardInput, ctx: z.RefinementCtx): void {
  const issue = (path: string, message: ErrorKey) => ctx.addIssue({ code: "custom", path: [path], message });

  if (details.applicantType === "business" && details.businessType === undefined) issue("businessType", "errors.field.required");
  if (details.applicantType === "individual" && details.businessType !== undefined) issue("businessType", "errors.field.invalid");

  const fields = details.detailsToCorrect;
  if (details.requestType === "correction" && (fields === undefined || fields.length === 0)) {
    issue("detailsToCorrect", "errors.field.required");
  }
  if (details.requestType === "new_pan" && fields !== undefined) issue("detailsToCorrect", "errors.field.invalid");
  if (
    details.applicantType === "business" &&
    fields?.some((field) => (PAN_INDIVIDUAL_ONLY_FIELDS as readonly string[]).includes(field))
  ) {
    issue("detailsToCorrect", "errors.field.invalid");
  }
}

export const PanCardDetails = obj({
  requestType: oneOf(PAN_REQUEST_TYPES),
  applicantType: oneOf(PAN_APPLICANT_TYPES),
  businessType: oneOf(PAN_BUSINESS_TYPES).optional(),
  detailsToCorrect: z
    .array(oneOf(PAN_CORRECTION_FIELDS), INVALID)
    .max(PAN_CORRECTION_FIELDS.length, INVALID)
    .refine((list) => new Set(list).size === list.length, INVALID)
    .optional(),
  notes: Text(0, 500, { multiline: true }).optional(),
}).superRefine(panCardRules);

/**
 * `notarise-now` is in person only. A person in India must pick a date and a slot. A person abroad
 * may leave both out (the office calls back in the chosen IST window), but if one is given the other
 * is required too.
 */
function requireNotariseSlotUnlessAbroad(
  request: { contact: { residency: { kind: "india" | "abroad" } }; details: { preferredDate?: string | undefined; preferredSlot?: string | undefined } },
  ctx: z.RefinementCtx,
): void {
  const { preferredDate, preferredSlot } = request.details;
  const required = request.contact.residency.kind === "india";
  const missing = (field: "preferredDate" | "preferredSlot") =>
    ctx.addIssue({ code: "custom", path: ["details", field], message: "errors.field.required" satisfies ErrorKey });

  if (preferredDate === undefined && (required || preferredSlot !== undefined)) missing("preferredDate");
  if (preferredSlot === undefined && (required || preferredDate !== undefined)) missing("preferredSlot");
}

// ---------------------------------------------------------------------------------------------
// Request union and response (docs/03 A5.2, A5.4)
// ---------------------------------------------------------------------------------------------

export const EnquiryRequest = z.discriminatedUnion(
  "service",
  [
    obj({ service: z.literal("e-bond-paper"), ...envelope, details: EBondDetails }),
    obj({ service: z.literal("notarise-now"), ...envelope, details: NotariseDetails }).superRefine(
      requireNotariseSlotUnlessAbroad,
    ),
    obj({ service: z.literal("document-drafting"), ...envelope, details: DraftingDetails }),
    obj({ service: z.literal("affidavit"), ...envelope, details: AffidavitDetails }),
    obj({ service: z.literal("meeseva-application"), ...envelope, details: MeeSevaDetails }),
    obj({ service: z.literal("legal-suggestion"), ...envelope, details: LegalSuggestionDetails }),
    obj({ service: z.literal("hire-an-advocate"), ...envelope, details: HireAdvocateDetails }),
    obj({ service: z.literal("advocate-notice"), ...envelope, details: AdvocateNoticeDetails }),
    obj({ service: z.literal("pan-card"), ...envelope, details: PanCardDetails }),
  ],
  INVALID,
);

/** Parsed and normalised: phone as E.164, text sanitised. */
export type EnquiryRequest = z.output<typeof EnquiryRequest>;
/** What a form sends: raw phone `{ country, national }` and unsanitised text. */
export type EnquiryRequestInput = z.input<typeof EnquiryRequest>;
export type EnquiryServiceKey = EnquiryRequest["service"];

export type EBondDetails = z.output<typeof EBondDetails>;
export type NotariseDetails = z.output<typeof NotariseDetails>;
export type DraftingDetails = z.output<typeof DraftingDetails>;
export type AffidavitDetails = z.output<typeof AffidavitDetails>;
export type MeeSevaDetails = z.output<typeof MeeSevaDetails>;
export type LegalSuggestionDetails = z.output<typeof LegalSuggestionDetails>;
export type HireAdvocateDetails = z.output<typeof HireAdvocateDetails>;
export type AdvocateNoticeDetails = z.output<typeof AdvocateNoticeDetails>;
export type PanCardDetails = z.output<typeof PanCardDetails>;
export type Contact = z.output<typeof Contact>;
export type Consent = z.output<typeof Consent>;

const EnquiryRefSchema = z.custom<EnquiryRef>((value) => isEnquiryRef(value), msg("errors.field.invalid"));

/** Server responses (docs/03 A5.4). The browser parses the body with this before trusting it. */
export const EnquiryResponse = z.discriminatedUnion("state", [
  z.strictObject({ ok: z.literal(true), state: z.enum(["accepted", "duplicate"]), ref: EnquiryRefSchema }), // 200
  z.strictObject({
    ok: z.literal(false),
    state: z.literal("invalid"),
    fieldErrors: z.record(z.string(), z.array(z.string())),
  }), // 422
  z.strictObject({ ok: z.literal(false), state: z.literal("forbidden") }), // 403: Turnstile or origin
  z.strictObject({
    ok: z.literal(false),
    state: z.literal("throttled"),
    retryAfterS: z.number().int().nonnegative(),
    summary: z.string().max(3000),
  }), // 429
  z.strictObject({
    ok: z.literal(false),
    state: z.literal("not_delivered"),
    ref: EnquiryRefSchema,
    persisted: z.boolean(), // always false in Phase 1
    summary: z.string().max(3000),
  }), // 503
]);
export type EnquiryResponse = z.output<typeof EnquiryResponse>;
