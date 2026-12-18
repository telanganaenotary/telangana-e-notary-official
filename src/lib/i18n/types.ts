import type { CatalogueKind, ExecutionHint } from "@/data/catalogue/types";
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
  meta: { titleDefault: string; titleTemplate: string; applicationName: string };
  skipLink: string;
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
    addressLabel: string;
    hoursLabel: string;
    hoursValue: string;
    emailLabel: string;
    grievance: NavLink;
    disclaimerHeading: string;
    /** Paragraphs of the site-wide disclaimer shown in the footer (docs/05 Â§2.1). */
    disclaimer: readonly string[];
    disclaimerLink: NavLink;
    copyright: string;
  };
  notFound: { title: string; body: string; links: readonly NavLink[] };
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

export interface HomeDictionary {
  /** Day 2 placeholder. Kept until T9.24 because src/app/(site)/page.tsx still reads it. */
  placeholder: { title: string; body: string };
  meta: PageMeta;
  hero: {
    title: string;
    subline: string;
    primaryCta: NavLink;
    secondaryCta: NavLink;
    quickActions: { heading: string; items: readonly NavLink[] };
  };
  services: { heading: string; intro: string; viewAll: NavLink };
  howItWorks: { heading: string; steps: readonly { title: string; body: string }[] };
  trust: { heading: string; intro: string; items: readonly LabelledValue[] };
  nriBand: { heading: string; body: string; cta: NavLink };
  finder: {
    heading: string;
    body: string;
    inputLabel: string;
    submitLabel: string;
    /** Form action and query parameter: submits to `/documents?q=`. */
    action: string;
    queryParam: string;
  };
  faq: { heading: string; items: readonly FaqEntry[] };
  disclaimer: { heading: string; paragraphs: readonly string[]; link: NavLink };
}

// ---------------------------------------------------------------------------
// About, Contact, NRI
// ---------------------------------------------------------------------------

export interface AboutDictionary {
  meta: PageMeta;
  title: string;
  lead: string;
  sections: readonly TextBlock[];
  facts: { heading: string; items: readonly LabelledValue[] };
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
  cta: NavLink;
  caution: string;
}

// ---------------------------------------------------------------------------
// Static service copy (docs/05 2.3 to 2.6). Not CMS-editable.
// ---------------------------------------------------------------------------

export interface ServicesStaticDictionary {
  index: { meta: PageMeta; title: string; intro: string };
  services: Readonly<Record<ServiceKey, { subLabel: string; statutoryNote: string }>>;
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
  /** "Bring originals to the office. Do not send copies online." */
  proofsReminder: string;
  /** "Bring it to the office. Do not send it online." for identity documents. */
  identityReminder: string;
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
  index: { departmentsHeading: string; openChecklist: string; serviceCountTemplate: string };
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
    resultsCountTemplate: string;
    noResults: string;
    kindsHeading: string;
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
    itemCountTemplate: string;
  };
}
