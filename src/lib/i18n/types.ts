import type { ServiceKey } from "@/lib/domain/services/keys";

// Dictionary shapes (structure.md §4). `en` is the source of truth; Phase 2 `te` must match.

export interface NavLink {
  label: string;
  href: string;
}

export interface LinkGroup {
  heading: string;
  links: readonly NavLink[];
}

export interface CommonDictionary {
  meta: { titleDefault: string; titleTemplate: string; applicationName: string };
  skipLink: string;
  nonAffiliation: string;
  /** Static header and footer service labels (tech.md §2). Not Sanity data. */
  serviceLabels: Readonly<Record<ServiceKey, string>>;
  header: {
    homeLabel: string;
    navLabel: string;
    nav: readonly NavLink[];
    menuLabel: string;
    cta: NavLink;
  };
  footer: {
    servicesHeading: string;
    documents: LinkGroup;
    legal: LinkGroup;
    contactHeading: string;
    addressLabel: string;
    hoursLabel: string;
    hoursValue: string;
    emailLabel: string;
    grievance: NavLink;
    disclaimerHeading: string;
    /** Paragraphs of the site-wide disclaimer shown in the footer (docs/05 §2.1). */
    disclaimer: readonly string[];
    disclaimerLink: NavLink;
    copyright: string;
  };
  notFound: { title: string; body: string; links: readonly NavLink[] };
}
