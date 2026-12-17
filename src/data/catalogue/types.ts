// Catalogue data model (docs/03 §6).

export type CatalogueKind = "affidavit" | "deed" | "agreement" | "nri";

export interface CatalogueCategory {
  id: string; // 'aff-identity'
  kind: CatalogueKind;
  slug: string; // URL segment: 'identity-name-civil-status'
  title: string; // from the source PDF heading
  intro: string; // 40–80 words, original copy (SEO + context)
  order: number;
}

export type ExecutionHint =
  | "stamp_paper"
  | "notary"
  | "registration_likely"
  | "consular_or_apostille"
  | "court_format"
  | "self_declaration_may_suffice"
  | "prescribed_form_first";

export interface CatalogueItem {
  id: string; // permanent: '<kindPrefix>-<categoryShort>-<slugified-title>'
  kind: CatalogueKind;
  categoryId: string;
  title: string; // verbatim from source list
  aliases: readonly string[]; // search synonyms ('one and same', 'alias')
  caveat?: string; // verbatim qualifiers from the source
  nriRelevant: boolean;
  hints: readonly ExecutionHint[];
  serviceKey: "affidavit" | "document-drafting";
}
