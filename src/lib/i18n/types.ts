import type { CatalogueKind, ExecutionHint } from "@/data/catalogue/types";
import type { ErrorKey } from "@/lib/domain/enquiry/error-keys";
import type { ServiceKey } from "@/lib/domain/services/keys";

// Dictionary shapes (structure.md Â§4). `en` is the source of truth; Phase 2 `te` must match.

export interface NavLink {
  label: string;
  href: string;
}

export interface LinkGroup {
  heading: string;
  links: readonly NavLink[];
}

export interface CommonDictionary {
  meta: { titleDefault: string; titleTemplate: string; applicationName: string; /** Web app manifest `short_name`. */ shortName: string };
  skipLink: string;
  /** Breadcrumb landmark label and the first crumb. */
  breadcrumbs: { label: string; home: string };
  /** Legal page header line. Template with `{version}` and `{date}`. */
  legalVersionTemplate: string;
  /** Label of the in-page navigation on long pages (legal pages, MeeSeva departments). */
  onThisPage: string;
  /** Screen-reader text of the page skeleton shown while a dynamic route streams in. */
  pageLoading: string;
  nonAffiliation: string;
  /** Static header and footer service labels (tech.md Â§2). Not Sanity data. */
  serviceLabels: Readonly<Record<ServiceKey, string>>;
  header: {
    homeLabel: string;
    navLabel: string;
    nav: readonly NavLink[];
    menuLabel: string;
    cta: NavLink;
  };
  footer: {
    servicesHeading: string;
    documents: LinkGroup;
    legal: LinkGroup;
    contactHeading: string;
    hoursLabel: string;
    hoursValue: string;
    phoneLabel: string;
    emailLabel: string;
    grievance: NavLink;
    contactLink: NavLink;
    socialHeading: string;
    /** Accessible names of the icon-only social links (they open in a new tab). */
    socialLabels: { facebook: string; instagram: string };
    disclaimerHeading: string;
    /** Paragraphs of the site-wide disclaimer shown in the footer (docs/05 Â§2.1). */
    disclaimer: readonly string[];
    disclaimerLink: NavLink;
    copyright: string;
    /** Decorative text around the footer seal (aria-hidden): brand and service area only. */
    sealRingText: string;
  };
  notFound: { title: string; body: string; links: readonly NavLink[] };
}

/** Copy for the (site) error boundary. A tiny standalone module because the boundary is a Client Component. */
export interface ErrorPageDictionary {
  title: string;
  body: string;
  retryLabel: string;
  /** Template with `{email}`. */
  contactTemplate: string;
}

// ---------------------------------------------------------------------------
// Legal documents (docs/05). Versioned: a text change bumps the version in
// src/content/en/legal/versions.ts, and the version is stored in each consent proof.
// ---------------------------------------------------------------------------

export interface LegalTable {
  caption: string;
  head: readonly string[];
  rows: readonly (readonly string[])[];
}

export interface LegalSection {
  /** Anchor id, unique within the document. */
  id: string;
  heading: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
  table?: LegalTable;
}

export interface LegalDocument {
  version: string;
  title: string;
  metaDescription: string;
  /** ISO date (YYYY-MM-DD) of the last text change. */
  updatedOn: string;
  sections: readonly LegalSection[];
}

// ---------------------------------------------------------------------------
// Shared page-copy shapes
// ---------------------------------------------------------------------------

export interface PageMeta {
  title: string;
  description: string;
}

export interface TextBlock {
  heading: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
}

export interface LabelledValue {
  label: string;
  value: string;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

// ---------------------------------------------------------------------------
// Home (docs/02 4.2)
// ---------------------------------------------------------------------------

/**
 * Names of the dual-tone home icons (src/components/home/home-icons.tsx). The dictionary picks an
 * icon per item, so copy and its pictogram stay together; the component owns the drawing.
 */
export type HomeIconName =
  | "enquiry"
  | "callback"
  | "payment"
  | "card"
  | "handling"
  | "delivery"
  | "soft-copy"
  | "rental"
  | "power-of-attorney"
  | "name-change"
  | "property"
  | "land-records"
  | "globe"
  | "affidavit"
  | "deed"
  | "agreement"
  | "ration"
  | "municipal"
  | "registration"
  | "education"
  | "clock"
  | "mail";

export interface HomeIconLink extends NavLink {
  icon: HomeIconName;
}

/** One audience card in the home showcase (section 4). */
export interface HomeAudienceCard {
  eyebrow: string;
  /** Full heading, read as one sentence; `headingHighlight` is its italic tail (must end `heading`). */
  heading: string;
  headingHighlight: string;
  body: string;
  points: readonly string[];
  cta: NavLink;
  /** Alt text for the editorial photo, used only once a photo file is dropped in (src/data/home-media.ts). */
  photoAlt: string;
}

export interface HomeDictionary {
  meta: PageMeta;
  hero: {
    eyebrow: string;
    title: string;
    /** A phrase inside `title` that is set in teal. Must be an exact substring of `title`. */
    titleHighlight: string;
    subline: string;
    /** Rendered as its own paragraph after the sub-line (docs/05 in-person notarisation). */
    notarisationNote: string;
    primaryCta: NavLink;
    secondaryCta: NavLink;
    /** `label` may hold one "\n": the hero dock sets each label on two lines (white-space: pre-line). */
    assurances: readonly { icon: HomeIconName; label: string }[];
    /**
     * The hero's glass stage (hero-glass-stage.tsx, docs/11 A11). `label`, `steps` and `facts` are
     * real HTML text on the glass cards; `art` strings are decorative (aria-hidden), except
     * `illustration`, the visible caption under the tray.
     */
    lifecycle: {
      /** Workflow card heading; it also names the ordered list of `steps`. */
      label: string;
      steps: readonly string[];
      facts: {
        /** The range itself is computed from src/data/stamp/denominations.ts (single source). */
        stampPaper: { label: string };
        nriDesk: { label: string; countries: readonly string[]; link: NavLink };
      };
      art: {
        sheetTitle: string;
        affidavitTitle: string;
        stampText: string;
        /** Visible caption under the hero tray's stamp-paper sample. */
        illustration: string;
        /** Printed words on the illustrated stamp paper (docs/11 D8). Decorative SVG text. */
        stampPaper: { band: string; words: string };
        /** Service words for the stamp paper's guilloche microprint (decorative text). */
        deskStamp: readonly string[];
      };
      /** Pause / play toggle for the ambient loop (docs/11 D7). */
      motion: { pause: string; play: string };
    };
  };
  services: {
    /** Quiet eyebrow above the heading (uppercase in CSS). */
    eyebrow: string;
    heading: string;
    /** Italic crimson end of the heading, after `heading` and a space. */
    headingHighlight: string;
    intro: string;
    viewAll: NavLink;
    /** Summary bar under the featured cards. `{shown}` and `{total}` are core-service counts. */
    summary: string;
    /** Visual CTA cue per home service card (not a separate link: the card title is the link). */
    ctas: Readonly<Record<ServiceKey, string>>;
  };
  finder: {
    heading: string;
    body: string;
    inputLabel: string;
    placeholder: string;
    submitLabel: string;
    /** Form action and query parameter: submits to `/documents?q=`. */
    action: string;
    queryParam: string;
    shortcutsLabel: string;
    shortcuts: readonly HomeIconLink[];
  };
  howItWorks: {
    eyebrow: string;
    heading: string;
    /** The closing words of `heading`, highlighted on the home page. Must end `heading`. */
    headingHighlight: string;
    intro: string;
    /** `by` names who acts at that step ("You" or "Our team"), shown above the step title. */
    steps: readonly { by: string; title: string; body: string }[];
    highlights: readonly { icon: HomeIconName; label: string }[];
    cta: NavLink;
    /** Words inside the decorative desk scene (aria-hidden). No numbers, names or real references. */
    scene: {
      enquiry: { title: string; service: string; serviceValue: string; name: string; callback: string; consent: string; send: string; ref: string };
      phone: { title: string; india: string; abroad: string; callback: string };
      fee: { title: string; stampDuty: string; stampDutyValue: string; serviceCharge: string; serviceChargeValue: string; link: string };
      document: { title: string; stamp: string };
      dispatch: { label: string; carrier: string; softCopy: string };
      /** One corner micro-label per glass sleeve, in step order (rendered uppercase, aria-hidden). */
      captions: readonly [string, string, string, string, string];
    };
  };
  audiences: {
    heading: string;
    /** `stageBadges` are the two frosted chips on the decorative stationery stage (aria-hidden). */
    professionals: HomeAudienceCard & { stageBadges: { callback: string; delivery: string } };
    /**
     * `sceneLabels` are the words on the decorative globe stage (aria-hidden): the three example
     * cities inside the SVG, and the "Worldwide" and origin pills over it (`zone` is set in mono).
     */
    nri: HomeAudienceCard & { sceneLabels: { origin: string; zone: string; worldwide: string; cities: readonly [string, string, string] } };
  };
  /** Dark "All 9 services" capsule strip between Who we work with and the document library. */
  serviceStrip: {
    /** Quiet eyebrow above the heading (uppercase in CSS). */
    eyebrow: string;
    heading: string;
    /** Italic coral-crimson end of the heading, after `heading` and a space. */
    headingHighlight: string;
    compare: NavLink;
    /** Pause / play toggle for the gliding strip (WCAG 2.2.2). `pause` is the name while it runs. */
    motion: { pause: string; play: string };
    /**
     * One short line under each capsule title. `{faceValues}` is replaced by the stamp face-value
     * range from src/data/stamp/denominations.ts and set in JetBrains Mono.
     */
    tags: Readonly<Record<ServiceKey, string>>;
  };
  library: {
    eyebrow: string;
    heading: string;
    /** The italic crimson tail of `heading` (a substring of it). */
    headingHighlight: string;
    body: string;
    /** No counts on the home page (owner decision): each kind shows its label and a short detail only. */
    kinds: readonly { kind: CatalogueKind; icon: HomeIconName; label: string; detail: string }[];
    cta: NavLink;
    /** The document-preparation reel: the status pill over the video and the Pause/Play labels. */
    reel: { badge: string; pause: string; play: string };
  };
  meesevaHub: {
    eyebrow: string;
    heading: string;
    /** The italic crimson tail of `heading` (a substring of it). */
    headingHighlight: string;
    body: string;
    demo: { caption: string; helpNote: string; items: readonly { label: string; answer: "have" | "help" }[] };
    departmentsLabel: string;
    /** `id` is a MeeSeva department id (src/data/meeseva/departments.ts). */
    departments: readonly { id: string; icon: HomeIconName; label: string }[];
    cta: NavLink;
  };
  /** Home FAQ: `headingHighlight` is the italic crimson tail of `heading` (it must occur in it). */
  faq: { eyebrow: string; heading: string; headingHighlight: string; intro: string; emailLabel: string; cta: NavLink; items: readonly FaqEntry[] };
}

// ---------------------------------------------------------------------------
// About, Contact, NRI
// ---------------------------------------------------------------------------

export interface AboutDictionary {
  meta: PageMeta;
  title: string;
  lead: string;
  sections: readonly TextBlock[];
  /** "Facts you can check" (moved from the home page): no legal name or street address here. */
  facts: { heading: string; intro: string; items: readonly LabelledValue[] };
  cta: NavLink;
}

export interface ContactDictionary {
  meta: PageMeta;
  title: string;
  lead: string;
  office: { heading: string; addressLabel: string; hoursLabel: string; hoursValue: string; pinLabel: string };
  emails: {
    heading: string;
    items: readonly { label: string; kind: "support" | "privacy" | "grievance"; description: string }[];
  };
  phone: { heading: string; configuredNote: string; unavailableNote: string };
  callback: TextBlock;
  cta: NavLink;
}

export interface NriDictionary {
  meta: PageMeta;
  title: string;
  lead: string;
  documents: { heading: string; intro: string; items: readonly string[]; cta: NavLink };
  execution: { heading: string; intro: string; options: readonly { title: string; body: string }[] };
  stamping: TextBlock;
  courier: TextBlock;
  callback: {
    heading: string;
    body: string;
    /** Values match the `callbackWindowIst` enum in docs/03 5.1. */
    windows: readonly { value: "07-10" | "10-13" | "13-16" | "16-19" | "19-22"; label: string }[];
  };
  servicesHeading: string;
  /** The NRI-relevant catalogue titles listed at the end of the page. */
  catalogue: { heading: string; intro: string };
  cta: NavLink;
  caution: string;
}

// ---------------------------------------------------------------------------
// Legality (/legality): the laws behind each service and how the business follows them.
// ---------------------------------------------------------------------------

export interface LegalityLaw {
  /** Anchor id for the "On this page" list. Lowercase, hyphenated, unique on the page. */
  id: string;
  title: string;
  /** Which services this law covers, in plain words. */
  appliesTo: string;
  says: readonly string[];
  weFollow: readonly string[];
}

export interface LegalityDictionary {
  meta: PageMeta;
  title: string;
  subtitle: string;
  lead: string;
  tocLabel: string;
  modes: {
    id: string;
    heading: string;
    intro: string;
    online: { title: string; items: readonly string[] };
    inPerson: { title: string; items: readonly string[] };
  };
  laws: {
    id: string;
    heading: string;
    intro: string;
    appliesToLabel: string;
    saysLabel: string;
    weFollowLabel: string;
    items: readonly LegalityLaw[];
  };
  remote: { id: string } & TextBlock;
  related: { id: string; heading: string; links: readonly NavLink[] };
  caution: string;
  cta: NavLink;
  secondaryCta: NavLink;
}

// ---------------------------------------------------------------------------
// Static service copy (docs/05 2.3 to 2.6). Not CMS-editable.
// ---------------------------------------------------------------------------

export interface ServicesStaticDictionary {
  index: { meta: PageMeta; title: string; intro: string };
  services: Readonly<
    Record<
      ServiceKey,
      {
        subLabel: string;
        statutoryNote: string;
        /** Alt text for the service photo on the glass service cards (src/data/service-media.ts). */
        photoAlt: string;
        /** Metadata pill in the card's photo frame. May use `{min}` and `{max}` (formatted rupees). */
        cardTag: string;
      }
    >
  >;
  /** Template with `{centreId}`. Replaces the first sentence of the MeeSeva note for an authorised centre. */
  meesevaAuthorisedSentence: string;
  bciGate: {
    heading: string;
    intro: string;
    confirmations: readonly string[];
    agree: string;
    back: string;
  };
  eBondDeclaration: string;
  feeNote: string;
  /** Reminder under "Documents we may need": documents are shared with the team after the call-back, never in the form. */
  proofsReminder: string;
  /** Reminder for identity documents: shared with the team after the call-back, never in the form. */
  identityReminder: string;
  /** Labels for the shared service-page components (T8.17 to T8.23). Code-sourced, not CMS-editable. */
  ui: {
    card: { pausedBadge: string; cta: string };
    hero: { turnaroundLabel: string; cta: string };
    fees: {
      heading: string;
      caption: string;
      columns: { item: string; paidTo: string; amount: string };
      payableTo: Readonly<Record<"government" | "operator" | "notary" | "advocate", string>>;
      /** Templates use `{amount}`, or `{min}` and `{max}`. */
      amount: { fixed: string; from: string; range: string; actuals: string; onRequest: string };
    };
    proofs: { heading: string; usually: string; ifApplicable: string };
    faqHeading: string;
    paused: { title: string; defaultMessage: string };
    /** Template with `{title}`, used when the CMS has no SEO title (docs/06 2). */
    meta: { titleTemplate: string };
  };
}

// ---------------------------------------------------------------------------
// MeeSeva (docs/03 7, docs/02 4.5)
// ---------------------------------------------------------------------------

export interface MeeSevaDictionary {
  meta: PageMeta;
  title: string;
  lead: string;
  /** Verbatim static note shown on every MeeSeva page (docs/03 7). */
  staticNote: string;
  /** Template with `{date}`, for example "Checklist last reviewed 14 Dec 2026". */
  reviewedLabel: string;
  /** ISO date from MEESEVA_REVIEWED_ON. */
  reviewedOn: string;
  index: { departmentsHeading: string; openChecklist: string };
  department: {
    metaTitleTemplate: string;
    metaDescriptionTemplate: string;
    servicesHeading: string;
    breadcrumbLabel: string;
  };
  checklist: {
    heading: string;
    have: string;
    needHelp: string;
    usually: string;
    ifApplicable: string;
    bringOriginal: string;
    /** Template with `{answered}` and `{total}`. */
    progress: string;
    continueCta: string;
    incompleteHint: string;
    identityReminder: string;
  };
}

// ---------------------------------------------------------------------------
// Documents (docs/02 4.4, docs/06)
// ---------------------------------------------------------------------------

export interface DocumentsDictionary {
  hub: {
    meta: PageMeta;
    title: string;
    lead: string;
    searchLabel: string;
    searchHint: string;
    /** Announced when a search has results. No count: the site shows no catalogue totals (owner decision 2026-12-23). */
    resultsFound: string;
    noResults: string;
    kindsHeading: string;
    /** Shown while a kind's titles load on first focus. */
    loading: string;
    loadFailed: string;
    /** Shown when more results match than are listed. No count. */
    moreResults: string;
  };
  kinds: Readonly<
    Record<
      CatalogueKind,
      { tabLabel: string; meta: PageMeta; title: string; lead: string; categoriesHeading: string }
    >
  >;
  category: {
    metaTitleTemplate: string;
    metaDescriptionTemplate: string;
    itemsHeading: string;
    requestCta: string;
    caveatLabel: string;
    nriBadge: string;
    hintsHeading: string;
    hints: Readonly<Record<ExecutionHint, string>>;
    verifyNote: string;
  };
}

// ---------------------------------------------------------------------------
// Validation messages (docs/03 5, tech.md A4). Keyed by the domain's `ErrorKey`, so a key added to
// error-keys.ts without text here, or the reverse, fails to compile.
// ---------------------------------------------------------------------------

export type ErrorsDictionary = Readonly<Record<ErrorKey, string>>;

// ---------------------------------------------------------------------------
// Enquiry forms (docs/02 6, docs/04 4, docs/05 6)
// ---------------------------------------------------------------------------

/** Label, optional hint under the field, and an optional "Why we ask" line (DPDP notice at the field). */
export interface FieldCopy {
  label: string;
  hint?: string;
  why?: string;
  placeholder?: string;
}

type Fields<K extends string> = Readonly<Record<K, FieldCopy>>;
type Options<K extends string> = Readonly<Record<K, string>>;

/** A run of the short notice. `href` makes it a link, `strong` makes it bold. */
export interface NoticeSegment {
  text: string;
  strong?: boolean;
  href?: string;
}

export interface FormsDictionary {
  common: {
    requiredMark: string;
    optionalMark: string;
    whyWeAsk: string;
    submit: string;
    submitting: string;
    next: string;
    back: string;
    review: string;
    /** Template with `{current}` and `{total}`. */
    stepOfTemplate: string;
    errorSummaryHeading: string;
    sensitiveDataWarning: string;
    selectPlaceholder: string;
    outsideTelangana: string;
    yes: string;
    no: string;
    /** Heading of the request form block, also the placeholder shown before the form loads. */
    requestHeading: string;
    formLoading: string;
    startRequest: string;
  };

  /** Catalogue title picker used by the drafting and affidavit forms. */
  picker: {
    /** Announced when the search has results. No count (owner decision 2026-12-23). */
    resultsFound: string;
    noResults: string;
    selectedLabel: string;
    change: string;
  };

  /** Applicant details, asked first on six services (client request 2026-12). The name is the contact full name. */
  applicant: {
    heading: string;
    intro: string;
    fields: Fields<"relation" | "relativeName" | "gender" | "address">;
  };

  /**
   * "How do you want to get this?" (client request 2026-12): the last question on seven services,
   * just before consent. Option keys match `DELIVERY_METHODS` in the enquiry schema.
   */
  delivery: {
    label: string;
    hint: string;
    options: Options<"soft_copy_and_doorstep" | "soft_copy_only">;
  };

  contact: {
    heading: string;
    intro: string;
    fields: Fields<
      | "fullName"
      | "phoneCountry"
      | "phone"
      | "email"
      | "preferredContact"
      | "preferredLanguage"
      | "residencyKind"
      | "district"
      | "country"
      | "timeZone"
      | "callbackWindow"
    >;
    preferredContact: Options<"call" | "whatsapp" | "email">;
    preferredLanguage: Options<"en" | "te" | "hi" | "ur">;
    residencyKind: Options<"india" | "abroad">;
    callbackWindow: Options<"07-10" | "10-13" | "13-16" | "16-19" | "19-22">;
  };

  honeypot: { label: string };

  phone: {
    /** India: names the exact format. */
    errorIndia: string;
    /** Other countries. Template with {country} and {code}. */
    errorTemplate: string;
  };

  consent: {
    heading: string;
    /** Screen-reader text after a link that opens a new tab. */
    opensInNewTab: string;
    /** Plain-language summary placed before the notice. */
    whyWeAskSummary: string;
    /** docs/05 6.2, word for word. The segments joined with "" are the text that is hashed. */
    shortNotice: readonly NoticeSegment[];
    /** docs/05 6.3: required. */
    privacyLabel: string;
    /** docs/05 6.3: optional, unticked. */
    whatsappLabel: string;
    fullNoticeLink: NavLink;
  };

  eBond: {
    steps: readonly [string, string, string, string, string];
    fields: Fields<
      | "purchaseFor"
      | "whomName"
      | "whomAddress"
      | "organisationName"
      | "representativeName"
      | "representativeDesignation"
      | "organisationAddress"
      | "stampCategory"
      | "denomination"
      | "otherAmount"
      | "quantity"
      | "documentType"
      | "purpose"
      | "placeState"
      | "placeDistrict"
      | "declaration"
    >;
    purchaseFor: Options<"self" | "another_individual" | "organisation">;
    denominationKind: Options<"preset" | "other" | "help_me_decide">;
    reviewHeading: string;
    reviewIntro: string;
    /** Template with `{amount}` and `{quantity}`. */
    stampValueTemplate: string;
    /** Row label in the review, for example "Government stamp value". */
    stampValueLabel: string;
    /** Shown for "Help me decide": no amount is entered. */
    helpMeDecideNote: string;
    notProvided: string;
  };

  notarise: {
    fields: Fields<"documentKind" | "documentStatus" | "signatories" | "preferredDate" | "preferredSlot" | "notes">;
    documentKind: Options<
      "affidavit" | "agreement" | "declaration" | "true_copy_attestation" | "power_of_attorney" | "other"
    >;
    documentStatus: Options<"ready_printed" | "need_drafting" | "need_stamp_paper">;
    preferredSlot: Options<"10-12" | "12-14" | "14-16" | "16-19">;
    abroadNote: string;
    /** NRI execution guidance shown instead of the date and time pickers. */
    abroadExecutionGuidance: string;
    inPersonNote: string;
  };

  drafting: {
    fields: Fields<
      | "catalogueItem"
      | "customTitle"
      | "partyFullName"
      | "partyRelation"
      | "partyRelativeName"
      | "partyAge"
      | "partyAddress"
      | "involvesImmovableProperty"
      | "propertyDistrict"
      | "briefFacts"
      | "needs"
    >;
    needs: Options<"stampPaper" | "notarisation" | "registrationGuidance">;
    parties: {
      heading: string;
      intro: string;
      first: string;
      second: string;
      /** Template with `{number}` (3 onwards). */
      otherTemplate: string;
      add: string;
      remove: string;
      limitReached: string;
    };
  };

  affidavit: {
    fields: Fields<
      "catalogueItem" | "customTitle" | "purpose" | "deponentIsApplicant" | "executionPlace" | "denomination"
    >;
    executionPlace: Options<"office_india" | "abroad_consulate" | "abroad_notary_apostille" | "not_sure">;
  };

  meeseva: {
    fields: Fields<"department" | "service" | "checklist" | "fscNumber" | "notes">;
    checklistAnswer: Options<"have" | "need_help">;
    incompleteNote: string;
  };

  advocate: {
    /** Advocate notice: the parties block that takes the place of the full name. */
    noticeParties: { heading: string; intro: string };
    fields: Fields<
      | "issueArea"
      | "briefFacts"
      | "urgency"
      | "deadlineDate"
      | "consultationMode"
      | "practiceArea"
      | "matterStage"
      | "forum"
      | "courtLocation"
      | "caseNumber"
      | "languages"
      | "noticeKind"
      | "noticeTopic"
      | "recipientType"
      | "recipientCity"
      | "eventDate"
      | "bankReturnMemoDate"
      | "amount"
      | "publication"
      | "publicNoticeDistrict"
    >;
    bciAcknowledged: string;
    advocateReviewAcknowledged: string;
    issueArea: Options<
      | "property_land"
      | "family_matrimonial"
      | "tenancy_rent"
      | "money_recovery_cheque"
      | "consumer"
      | "employment_service"
      | "documents_registration"
      | "succession_inheritance"
      | "criminal_procedure_info"
      | "nri_matters"
      | "other"
    >;
    urgency: Options<"routine" | "within_week" | "deadline_soon">;
    consultationMode: Options<"in_person" | "phone" | "video">;
    matterStage: Options<"pre_litigation" | "case_filed" | "appeal" | "documentation_only">;
    forum: Options<
      "district_court" | "high_court_telangana" | "consumer_commission" | "revenue_authority" | "tribunal" | "not_sure"
    >;
    noticeKind: Options<"legal_notice" | "public_notice">;
    legalNoticeTopic: Options<
      | "money_recovery"
      | "cheque_dishonour"
      | "tenancy_eviction"
      | "consumer_complaint"
      | "breach_of_contract"
      | "property_dispute"
      | "other"
    >;
    publicNoticeTopic: Options<"name_change" | "lost_document" | "property_title_objection" | "partnership_change" | "other">;
    recipientType: Options<"individual" | "business" | "government_body">;
    publication: Options<"telugu_daily" | "english_daily" | "both" | "advise_me">;
  };

  /** NSDL PAN support (9th service). Option keys mirror PAN_* in the enquiry schema. */
  pan: {
    fields: Fields<"requestType" | "applicantType" | "businessType" | "detailsToCorrect" | "notes">;
    requestType: Options<"new_pan" | "correction">;
    applicantType: Options<"individual" | "business">;
    businessType: Options<"company" | "firm_llp" | "trust" | "huf" | "society_association" | "other">;
    detailsToCorrect: Options<"name" | "dob_or_registration" | "fathers_name" | "address" | "photo_signature" | "contact_details">;
    /** Shown above the fields: support and guidance only, never an OTP or ID number. */
    guidanceNote: string;
  };

  /** Shown after a 200. `{ref}` is the reference. */
  success: {
    heading: string;
    bodyTemplate: string;
    duplicateTemplate: string;
    nextSteps: string;
    keepRef: string;
    newRequest: string;
    refLabel: string;
    copyRef: string;
    copiedRef: string;
    whatNextHeading: string;
    /** Exactly three bullets. */
    whatNext: readonly [string, string, string];
    officeHoursLabel: string;
    officeHours: string;
  };

  /** Non-2xx and network failures (docs/01 A5, A6). */
  failure: {
    /** 429. Template with `{minutes}`. */
    throttledTemplate: string;
    /** 403 from Turnstile: reset the widget. */
    turnstile: string;
    /** 403 from the origin check. */
    forbidden: string;
    /** 422 with no field to point at. */
    invalid: string;
    network: string;
    outdatedPage: string;
  };

  /** The dialog shown on a 503, a 429 or any timeout (docs/02 FallbackSummaryDialog). */
  fallbackDialog: {
    heading: string;
    /** Template with `{email}` and `{ref}`. */
    body: string;
    bodyNoRef: string;
    summaryLabel: string;
    copy: string;
    copied: string;
    emailIt: string;
    /** Template with `{ref}`. */
    mailSubjectTemplate: string;
    close: string;
    /** Banner after a reload when an unsent summary is still stored for this tab. */
    restoredNote: string;
    restoredShow: string;
  };

  turnstile: { label: string; failed: string; retry: string; pending: string };
}
/** One row of the automated WhatsApp list menu. Meta limits: title 24, description 72 characters. */
export interface WhatsAppMenuRowCopy {
  readonly title: string;
  readonly description: string;
}

export type WhatsAppMenuTopic = "services" | "meeseva" | "process" | "support";

/**
 * Automated WhatsApp replies and the admin digest email (src/content/en/whatsapp.ts). Not page copy,
 * so it is not part of `Dictionary`. Placeholders: {site} {phoneLine} {email} {office} {hours} {docType}.
 */
export interface WhatsAppDictionary {
  readonly menu: {
    readonly header: string;
    readonly body: string;
    readonly footer: string;
    readonly button: string;
    readonly sectionTitle: string;
    readonly rows: Readonly<Record<WhatsAppMenuTopic, WhatsAppMenuRowCopy>>;
  };
  readonly replies: Readonly<Record<WhatsAppMenuTopic | "fees" | "inPersonOnly" | "meesevaKeyword" | "documentType" | "location" | "media" | "capNotice", string>>;
  readonly documentTypes: Readonly<Record<"affidavit" | "poa" | "agreement" | "attestation" | "deed" | "notarisation", string>>;
  /** Shown only when the public business line is configured. Ends with a line break. */
  readonly supportPhoneLine: string;
  /** Used instead of `supportPhoneLine` when no public number may be shown. Ends with a line break. */
  readonly noPhoneLine: string;
  readonly digest: {
    readonly subjectTemplate: string;
    readonly fallbackSender: string;
    readonly intro: string;
    readonly nameLabel: string;
    readonly nameMissing: string;
    readonly phoneLabel: string;
    readonly phoneHidden: string;
    readonly messagesHeading: string;
    readonly droppedTemplate: string;
    readonly replyReminder: string;
    readonly mediaNote: string;
    readonly nonAffiliation: string;
  };
}

export interface CorporateDeskGroup {
  id: string;
  heading: string;
  intro: string;
  items: readonly LabelledValue[];
}

export interface CorporateDeskDictionary {
  meta: PageMeta;
  enquiryLabel: string;
  kicker: string;
  title: string;
  lead: string;
  boundary: {
    heading: string;
    intro: string;
    internalHeading: string;
    internalItems: readonly string[];
    externalHeading: string;
    externalItems: readonly string[];
  };
  groups: readonly CorporateDeskGroup[];
  hrExceptions: { heading: string; intro: string; items: readonly LabelledValue[] };
  pillars: { heading: string; intro: string; items: readonly { title: string; body: string; examples: string }[] };
  matrix: {
    heading: string;
    intro: string;
    caption: string;
    columns: { department: string; internal: string; external: string; documents: string };
    rows: readonly { department: string; internal: string; external: string; documents: string }[];
  };
  how: TextBlock;
  faq: { heading: string; items: readonly { question: string; answer: string }[] };
  notices: { heading: string; items: readonly string[] };
  hero: { primary: NavLink; secondary: NavLink };
  /** The enquiry section (#corporate-enquiry) and the field copy of its form. */
  enquiry: {
    heading: string;
    intro: string;
    start: string;
    fields: {
      companyName: { label: string; hint: string };
      roleDepartment: { label: string };
      requirementCategory: { label: string };
      city: { label: string; hint: string };
      requirement: { label: string; hint: string };
    };
    roles: Readonly<Record<"founder_director" | "legal_compliance" | "procurement_sales" | "admin_operations" | "hr_people_ops" | "finance" | "other", string>>;
    requirements: Readonly<
      Record<"tenders_gem_psu" | "leases_operations" | "b2b_contracts_stamping" | "external_legal_notices" | "hr_high_stakes" | "other_corporate", string>
    >;
  };
  /** Home page teaser for the Corporate Legal Desk. */
  teaser: {
    heading: string;
    /** Italic crimson end of the heading, as on the other home section headings. */
    headingHighlight: string;
    body: string;
    ctaLabel: string;
    image: { src: string; width: number; height: number; alt: string };
  };
  /** Service JSON-LD name and description (no ratings or reviews). */
  jsonLd: { name: string; description: string };
}