import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { documentsHubMetadata } from "@/lib/seo/metadata";
import { renderDocumentsHub } from "@/views/documents-hub";

export const metadata = documentsHubMetadata();

export default function DocumentsPage() {
  return renderDocumentsHub({ lang: DEFAULT_LOCALE });
}