import type { CommonDictionary } from "@/lib/i18n/types";

// Site-wide English copy (structure.md §4). Header and footer service labels are static here,
// never Sanity data, so only the 12 service-tagged routes revalidate on a publish (tech.md §2).
// Copy rules: the banned-word list in tech.md §6 applies to this file (BCI Rule 36).

export const common = {
  meta: {
    titleDefault: "Telangana e-Notary · Legal documents & notary support across Telangana and for NRIs",
    titleTemplate: "%s | Telangana e-Notary",
    applicationName: "Telangana e-Notary",
    shortName: "e-Notary",
  },

  skipLink: "Skip to main content",

  breadcrumbs: { label: "Breadcrumb", home: "Home" },
  legalVersionTemplate: "Version {version}. Last updated {date}.",
  onThisPage: "On this page",
  pageLoading: "Loading the page\u2026",

  // docs/05 §2.2
  nonAffiliation: "Independent private service. Not a Government of Telangana website.",

  // Card titles from product.md (Sanity may edit the card title on service pages; these stay static).
  serviceLabels: {
    "e-bond-paper": "Generate estamp paper / bond paper",
    "notarise-now": "Notarise Now",
    "document-drafting": "Generate Document",
    affidavit: "Affidavit",
    "meeseva-application": "MeeSeva Application",
    "legal-suggestion": "Legal Suggestion",
    "hire-an-advocate": "Hire an Advocate",
    "advocate-notice": "General Notice by Advocate",
    "pan-card": "NSDL PAN Card",
  },

  header: {
    homeLabel: "Telangana e-Notary home",
    navLabel: "Main",
    nav: [
      { label: "Services", href: "/services" },
      { label: "Documents", href: "/documents" },
      { label: "MeeSeva", href: "/meeseva-checklist" },
      { label: "NRI", href: "/nri-services" },
      { label: "Legality", href: "/legality" },
      { label: "Contact", href: "/contact" },
    ],
    menuLabel: "Menu",
    cta: { label: "Start a request", href: "/services" },
  },

  footer: {
    servicesHeading: "Services",
    documents: {
      heading: "Documents",
      links: [
        { label: "Affidavits", href: "/documents/affidavits" },
        { label: "Deeds", href: "/documents/deeds" },
        { label: "Agreements", href: "/documents/agreements" },
        { label: "NRI documents", href: "/documents/nri" },
        { label: "MeeSeva checklists", href: "/meeseva-checklist" },
        { label: "NRI services", href: "/nri-services" },
      ],
    },
    legal: {
      heading: "Legal",
      links: [
        { label: "Legality", href: "/legality" },
        { label: "Disclaimer", href: "/legal/disclaimer" },
        { label: "Privacy notice", href: "/legal/privacy" },
        { label: "Terms of use", href: "/legal/terms" },
        { label: "Refund and cancellation", href: "/legal/refund-policy" },
        { label: "Service delivery", href: "/legal/service-delivery" },
        { label: "Grievance redressal", href: "/legal/grievance" },
      ],
    },
    contactHeading: "Contact",
    hoursLabel: "Support hours",
    hoursValue: "Monday to Saturday, 10:00 AM to 9:00 PM IST",
    phoneLabel: "Phone",
    emailLabel: "Email",
    grievance: { label: "Grievance officer", href: "/legal/grievance" },
    contactLink: { label: "Contact us", href: "/contact" },
    socialHeading: "Follow us",
    socialLabels: {
      facebook: "Telangana e-Notary on Facebook (opens in a new tab)",
      instagram: "Telangana e-Notary on Instagram (opens in a new tab)",
    },
    disclaimerHeading: "Disclaimer",
    disclaimer: [
      "Telangana e-Notary is an independent private service. It is not a website of the Government of India, the Government of Telangana, MeeSeva or any court. Notarial acts are performed only in person by a Notary appointed under the Notaries Act, 1952; we do not offer online notarisation. Information here is general and is not legal advice.",
    ],
    disclaimerLink: { label: "Read the full disclaimer", href: "/legal/disclaimer" },
    copyright: "\u00a9 2026 Telangana e-Notary",
    // Brand wordmark spelling (e-NOTARY) plus the service area. No legal name or address in the chrome.
    sealRingText: "TELANGANA e-NOTARY \u00b7 DOCUMENT SUPPORT ACROSS TELANGANA \u00b7 ",
  },

  notFound: {
    title: "Page not found",
    body: "The page you asked for does not exist or has moved.",
    links: [
      { label: "Go to the home page", href: "/" },
      { label: "Browse services", href: "/services" },
      { label: "Find a document", href: "/documents" },
      { label: "Contact us", href: "/contact" },
    ],
  },
} as const satisfies CommonDictionary;
