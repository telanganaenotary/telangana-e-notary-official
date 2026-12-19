import { getServiceContentRepository } from "@/lib/container";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { homeMetadata } from "@/lib/seo/metadata";
import { renderHome } from "@/views/home";

export const metadata = homeMetadata();

export default async function HomePage() {
  const services = await getServiceContentRepository().listAll();
  return renderHome({ lang: DEFAULT_LOCALE, services });
}