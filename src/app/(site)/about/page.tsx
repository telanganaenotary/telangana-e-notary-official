import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { aboutMetadata } from "@/lib/seo/metadata";
import { renderAbout } from "@/views/about";

export const metadata = aboutMetadata();

export default function AboutPage() {
  return renderAbout({ lang: DEFAULT_LOCALE });
}
