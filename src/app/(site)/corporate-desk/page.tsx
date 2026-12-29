import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { corporateDeskMetadata } from "@/lib/seo/metadata";
import { renderCorporateDesk } from "@/views/corporate-desk";

export const metadata = corporateDeskMetadata();

export default function CorporateDeskPage() {
  return renderCorporateDesk({ lang: DEFAULT_LOCALE });
}
