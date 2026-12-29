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

export const Gender = oneOf(["male", "female", "other"]);

/**
 * Applicant details (client request 2026-12), asked first on six services: e-bond-paper, notarise-now,
 * document-drafting, affidavit, meeseva-application and pan-card. The applicant's name is
 * `contact.fullName`. The address is one free-text box (it replaced the separate line, village,
 * mandal, district, state and PIN fields of the e-Bond form). `Text` refuses Aadhaar-like values.
 */
export const Applicant = obj({
  relation: Relation,
  relativeName: PersonName,
  gender: Gender,
  address: Text(10, 300, { multiline: true }),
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
    obj({ kind: z.literal("other"), amountInr: integer(10, 1_000, "errors.stampAmount.invalid") }),
    obj({ kind: z.literal("help_me_decide") }),
  ],
  INVALID,
);

/**
 * "How do you want to get this?" (client request 2026-12): the last question on seven services
 * (e-bond-paper, notarise-now, document-drafting, affidavit, meeseva-application, advocate-notice,
 * pan-card). It replaced the e-Bond "How should we deliver it?" question and its office-collection
 * options. Doorstep delivery is by India Post, and its charge is extra (service delivery policy).
 */
export const DELIVERY_METHODS = ["soft_copy_and_doorstep", "soft_copy_only"] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];
export const Delivery = oneOf(DELIVERY_METHODS);

export const EBondDetails = obj({
  applicant: Applicant,
  purchaseFor: PurchaseFor,
  stamp: obj({
    category: oneOf(STAMP_CATEGORY_IDS),
    denomination: StampDenomination,
    // No upper limit is shown to the customer; 9,999 is only a sanity cap on the request size.
    quantity: integer(1, 9_999, "errors.quantity.invalid"),
    // Both optional (client request): left blank, they are settled on the call. A blank document box
    // reaches the server as `{}` (dropEmpty keeps the object), so the label is optional inside too.
    documentType: obj({ catalogueId: CatalogueIdSchema.optional(), label: Text(2, 80).optional() }).optional(),
    purpose: Text(10, 500, { multiline: true }).optional(),
    placeOfUse: obj({ state: oneOf(INDIAN_STATES_AND_UTS), district: Text(2, 60) }),
  }),
  declarationAccepted: mustBeTrue("errors.declaration.required"),
  delivery: Delivery,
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
  applicant: Applicant,
  documentKind: oneOf(["affidavit", "agreement", "declaration", "true_copy_attestation", "power_of_attorney", "other"]),
  documentStatus: oneOf(["ready_printed", "need_drafting", "need_stamp_paper"]),
  signatories: integer(1, 10),
  // Required for a person in India, optional for an NRI (who is called back in their IST window).
  // The residency rule lives on the `notarise-now` member of `EnquiryRequest`, which sees `contact`.
  // A date and a slot always come as a pair.
  preferredDate: isoDate().refine((date) => isWorkingDayWithin60DaysIST(date), msg("errors.date.workingDay")).optional(),
  preferredSlot: oneOf(["10-12", "12-14", "14-16", "16-19"]).optional(),
  notes: Text(0, 500, { multiline: true }).optional(),
  delivery: Delivery,
});

// ---------------------------------------------------------------------------------------------
// 3. document-drafting and 4. affidavit (docs/03 A5.3 #3, #4)
// ---------------------------------------------------------------------------------------------

const hasTitle = (d: { catalogueItemId?: string | undefined; customTitle?: string | undefined }) =>
  Boolean(d.catalogueItemId || d.customTitle);
const titleRequired = { path: ["customTitle"], error: "errors.document.titleRequired" satisfies ErrorKey };

/**
 * One party to a deed or agreement. No identity numbers: Aadhaar and similar details are taken on the
 * call or at signing, never on the website (product guardrail 3). `Text` already refuses an
 * Aadhaar-like or PAN-like value typed into the address.
 */
export const DraftingParty = obj({
  fullName: PersonName,
  relation: Relation,
  relativeName: PersonName,
  age: integer(1, 120, "errors.age.invalid"),
  address: Text(10, 240, { multiline: true }),
});

/** First and second party are always asked for; "+ Add another party" allows up to this many in total. */
export const MIN_DRAFTING_PARTIES = 2;
export const MAX_DRAFTING_PARTIES = 10;

export const DraftingDetails = obj({
  applicant: Applicant,
  catalogueItemId: CatalogueIdSchema.refine(isKind(["deed", "agreement", "nri"]), msg("errors.catalogue.invalid")).optional(),
  customTitle: Text(3, 80).optional(),
  parties: z
    .array(DraftingParty, INVALID)
    .min(MIN_DRAFTING_PARTIES, msg("errors.field.required"))
    .max(MAX_DRAFTING_PARTIES, msg("errors.field.invalid")),
  involvesImmovableProperty: bool(),
  propertyDistrict: Text(2, 60).optional(),
  briefFacts: Text(10, 1000, { multiline: true }),
  needs: obj({ stampPaper: bool(), notarisation: bool(), registrationGuidance: bool() }),
  delivery: Delivery,
}).refine(hasTitle, titleRequired);

export const AffidavitDetails = obj({
  applicant: Applicant,
  catalogueItemId: CatalogueIdSchema.refine(isKind(["affidavit"]), msg("errors.catalogue.invalid")).optional(),
  customTitle: Text(3, 80).optional(),
  purpose: Text(10, 500, { multiline: true }),
  deponentIsApplicant: bool(),
  executionPlace: oneOf(["office_india", "abroad_consulate", "abroad_notary_apostille", "not_sure"]),
  // Client request 2026-12: the stamp value for the affidavit, from the six owner-confirmed presets
  // (Rs. 10 to Rs. 1,000). It replaces "Who will receive it?" and "Do you need stamp paper?".
  denomination: oneOf(DENOMINATION_IDS),
  delivery: Delivery,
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

/** Letters and digits as printed on the card, with optional spaces, hyphens or slashes between them. */
const FSC_NUMBER = /^[A-Za-z0-9]+(?:[ /-][A-Za-z0-9]+)*$/;
/** The whole value is an Aadhaar-shaped (12 digits, 2-9 first, optional 4-4-4 grouping) or PAN-shaped ID. */
const BARE_GOVERNMENT_ID = [/^[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}$/, /^[A-Z]{3}[ABCFGHLJPT][A-Z]\d{4}[A-Z]$/i] as const;

export const MeeSevaDetails = obj({
  applicant: Applicant,
  departmentId: oneOf(MEESEVA_DEPARTMENT_IDS),
  serviceId: z.string(INVALID).max(80, INVALID),
  checklist: z.record(z.string(INVALID).max(80, INVALID), oneOf(["have", "need_help"]), INVALID),
  // Client request 2026-12: optional Food Security Card (ration card) number. It replaces "What would
  // you like next?". FSC reference numbers carry 12 digits after a letter prefix (for example
  // FSN578059416777), so the free-text Aadhaar screen would refuse them. Instead the whole value is
  // checked: a bare 12-digit Aadhaar-shaped number, or a PAN-shaped value, is still refused.
  fscNumber: z
    .string(INVALID)
    .max(120, msg("errors.text.tooLong"))
    .transform((value) => sanitizeText(value))
    .pipe(
      z
        .string()
        .min(4, msg("errors.text.tooShort"))
        .max(30, msg("errors.text.tooLong"))
        .refine((value) => !BARE_GOVERNMENT_ID.some((pattern) => pattern.test(value)), msg("errors.text.governmentId"))
        .refine((value) => FSC_NUMBER.test(value), msg("errors.fsc.invalid")),
    )
    .optional(),
  notes: Text(0, 500, { multiline: true }).optional(),
  delivery: Delivery,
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

/** A legal notice is between two parties; a public notice (name change, lost document) may have one. */
export const MIN_NOTICE_PARTIES = { legal_notice: 2, public_notice: 1 } as const;

export const AdvocateNoticeDetails = obj({
  bciAcknowledged: mustBeTrue("errors.bci.required"),
  // Client request 2026-12: the parties replace the contact full name on this form. The first party's
  // name is sent as `contact.fullName` (EnquiryForm `fullNameFromFirstParty`). Same party fields as
  // document drafting, and the same "no ID numbers" rule.
  parties: z.array(DraftingParty, INVALID).min(1, msg("errors.field.required")).max(MAX_DRAFTING_PARTIES, msg("errors.field.invalid")),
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
  delivery: Delivery,
}).superRefine((details, ctx) => {
  if (details.parties.length < MIN_NOTICE_PARTIES[details.notice.kind]) {
    ctx.addIssue({ code: "custom", path: ["parties"], message: "errors.field.required" satisfies ErrorKey });
  }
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
  applicant: Applicant,
  requestType: oneOf(PAN_REQUEST_TYPES),
  applicantType: oneOf(PAN_APPLICANT_TYPES),
  businessType: oneOf(PAN_BUSINESS_TYPES).optional(),
  detailsToCorrect: z
    .array(oneOf(PAN_CORRECTION_FIELDS), INVALID)
    .max(PAN_CORRECTION_FIELDS.length, INVALID)
    .refine((list) => new Set(list).size === list.length, INVALID)
    .optional(),
  notes: Text(0, 500, { multiline: true }).optional(),
  delivery: Delivery,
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
// Corporate Legal Desk (/corporate-desk). An enquiry-only service: it is NOT one of the 9 core
// services (no card, no CMS document, no catalogue entry), so it is not in SERVICE_KEYS. It adds one
// member to the request union and leaves the nine existing members unchanged. The work email is
// required here, although `contact.email` is optional elsewhere.
// ---------------------------------------------------------------------------------------------

export const CORPORATE_DESK_SERVICE = "corporate-desk" as const;

export const CORPORATE_ROLES = [
  "founder_director",
  "legal_compliance",
  "procurement_sales",
  "admin_operations",
  "hr_people_ops",
  "finance",
  "other",
] as const;

export const CORPORATE_REQUIREMENTS = [
  "tenders_gem_psu",
  "leases_operations",
  "b2b_contracts_stamping",
  "external_legal_notices",
  "hr_high_stakes",
  "other_corporate",
] as const;

export const CorporateDeskDetails = obj({
  companyName: Text(2, 120),
  roleDepartment: oneOf(CORPORATE_ROLES),
  requirementCategory: oneOf(CORPORATE_REQUIREMENTS),
  city: Text(2, 60).optional(),
  requirement: Text(20, 1500, { multiline: true }),
});

function requireWorkEmail(request: { contact: { email?: string | undefined } }, ctx: z.RefinementCtx): void {
  if (!request.contact.email) {
    ctx.addIssue({ code: "custom", path: ["contact", "email"], message: "errors.field.required" satisfies ErrorKey });
  }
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

/** The Corporate Legal Desk member. Kept apart from `EnquiryRequest`, which stays the 9 core services. */
export const CorporateDeskRequest = obj({ service: z.literal(CORPORATE_DESK_SERVICE), ...envelope, details: CorporateDeskDetails }).superRefine(
  requireWorkEmail,
);

/**
 * What POST /api/enquiry accepts: the 9 core services plus the enquiry-only Corporate Legal Desk. The
 * browser form, the pipeline, the record and the summary use this one. `EnquiryRequest` is unchanged.
 */
export const AnyEnquiryRequest = z.discriminatedUnion("service", [...EnquiryRequest.options, CorporateDeskRequest], INVALID);
export type AnyEnquiryRequest = z.output<typeof AnyEnquiryRequest>;
export type AnyEnquiryRequestInput = z.input<typeof AnyEnquiryRequest>;
export type EnquiryServiceKey = AnyEnquiryRequest["service"];

export type EBondDetails = z.output<typeof EBondDetails>;
export type NotariseDetails = z.output<typeof NotariseDetails>;
export type DraftingDetails = z.output<typeof DraftingDetails>;
export type DraftingParty = z.output<typeof DraftingParty>;
export type Applicant = z.output<typeof Applicant>;
export type AffidavitDetails = z.output<typeof AffidavitDetails>;
export type MeeSevaDetails = z.output<typeof MeeSevaDetails>;
export type LegalSuggestionDetails = z.output<typeof LegalSuggestionDetails>;
export type HireAdvocateDetails = z.output<typeof HireAdvocateDetails>;
export type AdvocateNoticeDetails = z.output<typeof AdvocateNoticeDetails>;
export type PanCardDetails = z.output<typeof PanCardDetails>;
export type CorporateDeskDetails = z.output<typeof CorporateDeskDetails>;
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
