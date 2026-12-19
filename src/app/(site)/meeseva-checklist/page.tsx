import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { meesevaIndexMetadata } from "@/lib/seo/metadata";
import { renderMeeSevaIndex } from "@/views/meeseva-index";

export const metadata = meesevaIndexMetadata();

export default function MeeSevaChecklistPage() {
  return renderMeeSevaIndex({ lang: DEFAULT_LOCALE });
}