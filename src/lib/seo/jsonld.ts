import { SITE } from "@/data/site";
import { readBusinessPhone } from "@/lib/business-phone";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { absoluteUrl } from "./urls";

// JSON-LD builders (docs/06). Only these four schema.org types are emitted: ProfessionalService,
// WebSite, Service and BreadcrumbList. Never Notary, LegalService, Attorney or GovernmentOrganization:
// the business is a private document-assistance service and must not imply a legal or government
// status (docs/05). `telephone` appears only when BUSINESS_PHONE_E164 is declared in src/data/site.ts.
// The ProfessionalService block is emitted on the home page, so it carries neither the legal name nor
// the street address (docs/11 positioning note): locality, region and country only.

export type JsonLdObject = Record<string, unknown>;

const CONTEXT = "https://schema.org";
const BUSINESS_ID = "#business";
const WEBSITE_ID = "#website";
/** Schema.org day names for "Monday to Saturday" (SITE.hours.days). */
const OPEN_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

const businessId = () => `${absoluteUrl("/")}/${BUSINESS_ID}`;
const websiteId = () => `${absoluteUrl("/")}/${WEBSITE_ID}`;

export function buildProfessionalServiceJsonLd(options: { phone?: string | undefined } = {}): JsonLdObject {
  const { home } = getDictionary(DEFAULT_LOCALE);
  const phone = "phone" in options ? options.phone : readBusinessPhone();
  const { address, hours } = SITE;
  return {
    "@context": CONTEXT,
    "@type": "ProfessionalService",
    "@id": businessId(),
    name: SITE.brand,
    description: home.meta.description,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/brand/logo.png"),
    email: SITE.email.support,
    ...(phone ? { telephone: phone } : {}),
    address: {
      "@type": "PostalAddress",
      addressLocality: address.locality,
      addressRegion: address.region,
      addressCountry: address.country,
      ...(address.postalCode ? { postalCode: address.postalCode } : {}),
    },
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: [...OPEN_DAYS], opens: hours.opens, closes: hours.closes },
    ],
    areaServed: { "@type": "AdministrativeArea", name: address.region },
  };
}

export function buildWebSiteJsonLd(): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "WebSite",
    "@id": websiteId(),
    name: SITE.brand,
    url: absoluteUrl("/"),
    inLanguage: "en-IN",
    publisher: { "@id": businessId() },
  };
}

export interface ServiceJsonLdInput {
  name: string;
  description: string;
  /** Internal path of the service page, for example `/services/affidavit`. */
  path: string;
}

export function buildServiceJsonLd({ name, description, path }: ServiceJsonLdInput): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "Service",
    name,
    description,
    url: absoluteUrl(path),
    provider: { "@id": businessId() },
    areaServed: { "@type": "AdministrativeArea", name: SITE.address.region },
  };
}

/** `items` run from the home page to the current page. Every `href` is an internal path. */
export function buildBreadcrumbListJsonLd(items: readonly NavLink[]): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      item: absoluteUrl(item.href),
    })),
  };
}
