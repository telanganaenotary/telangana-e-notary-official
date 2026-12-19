import { getServiceContentRepository } from "@/lib/container";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { servicesIndexMetadata } from "@/lib/seo/metadata";
import { renderServicesIndex } from "@/views/services-index";

export const metadata = servicesIndexMetadata();

export default async function ServicesPage() {
  const services = await getServiceContentRepository().listAll();
  return renderServicesIndex({ lang: DEFAULT_LOCALE, services });
}