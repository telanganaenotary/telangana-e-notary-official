import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { contactMetadata } from "@/lib/seo/metadata";
import { renderContact } from "@/views/contact";

export const metadata = contactMetadata();

export default function ContactPage() {
  return renderContact({ lang: DEFAULT_LOCALE });
}
