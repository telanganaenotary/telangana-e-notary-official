import type { Metadata } from "next";
import type { CatalogueCategory, CatalogueKind } from "@/data/catalogue/types";
import type { MeeSevaDepartment } from "@/data/meeseva/types";
import type { ServiceKey } from "@/lib/domain/services/keys";
import { fillTemplate } from "@/lib/forms/helpers";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";
import type { PageMeta } from "@/lib/i18n/types";
import { legalDocumentFor } from "./legal-documents";
import {
  absoluteUrl,
  CORPORATE_DESK_PATH,
  documentCategoryPath,
  documentKindPath,
  legalPath,
  meesevaDepartmentPath,
  servicePath,
  STATIC_PATHS,
  type LegalSlug,
} from "./urls";

// Metadata builders per page type (docs/06 2). Titles and descriptions come from the dictionary or
// from the caller (Sanity content); nothing here is copy. No phone number is ever written into a
// title, description or Open Graph field (docs/06 2). Every canonical is absolute (via absoluteUrl).

const OG_LOCALE = { en: "en_IN" } as const satisfies Record<Locale, string>;

/** The static social card (src/app/opengraph-image.png, 1200 x 630). */
const OG_IMAGE_PATH = "/opengraph-image.png";

/** Meta description ceiling for derived descriptions (docs/06 2: first 155 chars of the intro). */
export const DERIVED_DESCRIPTION_MAX = 155;

/** Cuts at the last word boundary within `max` characters and adds an ellipsis when it cut. */
export function truncateDescription(text: string, max: number = DERIVED_DESCRIPTION_MAX): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max - 1);
  const cut = slice.lastIndexOf(" ");
  return `${(cut > max * 0.6 ? slice.slice(0, cut) : slice).replace(/[\s,;:.\-]+$/, "")}\u2026`;
}

interface PageSeo {
  /** Plain string: the title template is applied. `{ absolute }` skips the template (home). */
  title: string | { absolute: string };
  description: string;
  path: string;
  lang?: Locale;
}

/** The base builder: title, description, absolute canonical and Open Graph (`en_IN`). */
export function pageMetadata({ title, description, path, lang = DEFAULT_LOCALE }: PageSeo): Metadata {
  const { common } = getDictionary(lang);
  const ogTitle = typeof title === "string" ? common.meta.titleTemplate.replace("%s", title) : title.absolute;
  const url = absoluteUrl(path);
  return {
    title: typeof title === "string" ? title : { absolute: title.absolute },
    description,
    alternates: { canonical: url },
    // A page-level openGraph replaces the layout's object, and with it the image Next adds from the
    // file src/app/opengraph-image.png. So the site-wide fields and that static 1200 x 630 image repeat
    // here (no image generation, tech.md A6).
    openGraph: {
      type: "website",
      siteName: common.meta.applicationName,
      locale: OG_LOCALE[lang],
      url,
      title: ogTitle,
      description,
      images: [{ url: absoluteUrl(OG_IMAGE_PATH), width: 1200, height: 630, alt: common.meta.applicationName }],
    },
  };
}

export function homeMetadata(lang: Locale = DEFAULT_LOCALE): Metadata {
  const { common, home } = getDictionary(lang);
  return pageMetadata({ title: { absolute: common.meta.titleDefault }, description: home.meta.description, path: STATIC_PATHS.home, lang });
}

/** About, Contact, /services, /documents, /meeseva-checklist and /nri-services: dictionary `meta`. */
export function staticPageMetadata(path: string, meta: PageMeta, lang: Locale = DEFAULT_LOCALE): Metadata {
  return pageMetadata({ title: meta.title, description: meta.description, path, lang });
}

export function aboutMetadata(lang: Locale = DEFAULT_LOCALE): Metadata {
  return staticPageMetadata(STATIC_PATHS.about, getDictionary(lang).about.meta, lang);
}

export function corporateDeskMetadata(lang: Locale = DEFAULT_LOCALE): Metadata {
  const { meta } = getDictionary(lang).corporateDesk;
  return { ...pageMetadata({ title: meta.title, description: meta.description, path: CORPORATE_DESK_PATH, lang }), robots: { index: false, follow: false } };
}

export function contactMetadata(lang: Locale = DEFAULT_LOCALE): Metadata {
  return staticPageMetadata(STATIC_PATHS.contact, getDictionary(lang).contact.meta, lang);
}

export function nriMetadata(lang: Locale = DEFAULT_LOCALE): Metadata {
  return staticPageMetadata(STATIC_PATHS.nriServices, getDictionary(lang).nri.meta, lang);
}

export function legalityMetadata(lang: Locale = DEFAULT_LOCALE): Metadata {
  return staticPageMetadata(STATIC_PATHS.legality, getDictionary(lang).legality.meta, lang);
}

export function servicesIndexMetadata(lang: Locale = DEFAULT_LOCALE): Metadata {
  return staticPageMetadata(STATIC_PATHS.services, getDictionary(lang).servicesStatic.index.meta, lang);
}

export function documentsHubMetadata(lang: Locale = DEFAULT_LOCALE): Metadata {
  return staticPageMetadata(STATIC_PATHS.documents, getDictionary(lang).documents.hub.meta, lang);
}

export function meesevaIndexMetadata(lang: Locale = DEFAULT_LOCALE): Metadata {
  return staticPageMetadata(STATIC_PATHS.meesevaChecklist, getDictionary(lang).meeseva.meta, lang);
}

/** `title` and `description` already resolved by the caller: Sanity `seo.*` first, then the fallback (docs/06 2). */
export function serviceMetadata(key: ServiceKey, seo: PageMeta, lang: Locale = DEFAULT_LOCALE): Metadata {
  return pageMetadata({ title: seo.title, description: seo.description, path: servicePath(key), lang });
}

export function documentKindMetadata(kind: CatalogueKind, lang: Locale = DEFAULT_LOCALE): Metadata {
  return staticPageMetadata(documentKindPath(kind), getDictionary(lang).documents.kinds[kind].meta, lang);
}

export function documentCategoryMetadata(category: CatalogueCategory, lang: Locale = DEFAULT_LOCALE): Metadata {
  const { category: dict } = getDictionary(lang).documents;
  return pageMetadata({
    title: fillTemplate(dict.metaTitleTemplate, { category: category.title }),
    description: truncateDescription(category.intro),
    path: documentCategoryPath(category.kind, category.slug),
    lang,
  });
}

export function meesevaDepartmentMetadata(department: MeeSevaDepartment, lang: Locale = DEFAULT_LOCALE): Metadata {
  const { department: dict } = getDictionary(lang).meeseva;
  return pageMetadata({
    title: fillTemplate(dict.metaTitleTemplate, { department: department.title }),
    description: fillTemplate(dict.metaDescriptionTemplate, { department: department.title }),
    path: meesevaDepartmentPath(department.id),
    lang,
  });
}

export function legalMetadata(slug: LegalSlug, lang: Locale = DEFAULT_LOCALE): Metadata {
  const doc = legalDocumentFor(getDictionary(lang), slug);
  return pageMetadata({ title: doc.title, description: doc.metaDescription, path: legalPath(slug), lang });
}
