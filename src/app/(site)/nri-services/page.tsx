import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { nriMetadata } from "@/lib/seo/metadata";
import { renderNri } from "@/views/nri";

export const metadata = nriMetadata();

export default function NriServicesPage() {
  return renderNri({ lang: DEFAULT_LOCALE });
}