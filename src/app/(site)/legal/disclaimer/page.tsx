import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { legalDocumentFor } from "@/lib/seo/legal-documents";
import { legalMetadata } from "@/lib/seo/metadata";
import { legalPath } from "@/lib/seo/urls";
import { renderLegalPage } from "@/views/legal-page";

const SLUG = "disclaimer";

export const metadata = legalMetadata(SLUG);

export default function DisclaimerPage() {
  return renderLegalPage({ lang: DEFAULT_LOCALE, doc: legalDocumentFor(getDictionary(DEFAULT_LOCALE), SLUG), path: legalPath(SLUG) });
}