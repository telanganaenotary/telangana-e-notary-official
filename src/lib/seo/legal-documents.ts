import { assertNever } from "@/lib/assert-never";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { LegalDocument } from "@/lib/i18n/types";
import type { LegalSlug } from "./urls";

/** The dictionary document behind each /legal/<slug> URL. Exhaustive over LegalSlug. */
export function legalDocumentFor(dict: Dictionary, slug: LegalSlug): LegalDocument {
  switch (slug) {
    case "disclaimer":
      return dict.legal.disclaimer;
    case "privacy":
      return dict.legal.privacy;
    case "terms":
      return dict.legal.terms;
    case "refund-policy":
      return dict.legal.refund;
    case "service-delivery":
      return dict.legal.serviceDelivery;
    case "grievance":
      return dict.legal.grievance;
    default:
      return assertNever(slug);
  }
}
