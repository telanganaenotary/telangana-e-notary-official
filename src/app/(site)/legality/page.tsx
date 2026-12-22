import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { legalityMetadata } from "@/lib/seo/metadata";
import { renderLegality } from "@/views/legality";

export const metadata = legalityMetadata();

export default function LegalityPage() {
  return renderLegality({ lang: DEFAULT_LOCALE });
}
