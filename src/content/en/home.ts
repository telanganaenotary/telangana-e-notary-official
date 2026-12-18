import { common } from "@/content/en/common";
import { orPending, SITE, SITE_ADDRESS_LINES } from "@/data/site";
import type { HomeDictionary } from "@/lib/i18n/types";

// Home page copy (docs/02 4.2). Trust facts are verifiable facts only: no testimonials, ratings,
// counts or superlatives (BCI Rule 36). The office address and hours come from SITE.
//
// `placeholder` stays until T9.24, because src/app/(site)/page.tsx still reads it.

export const home = {
  placeholder: {
    title: "Documents, stamp paper and notary support in Sirpur Kagaznagar",
    body: "Launching 31 December 2026.",
  },

  meta: {
    title: "Stamp paper, affidavits and notary support in Sirpur Kagaznagar",
    description:
      "Stamp paper, affidavits, deeds, agreements and in-person notary appointments from Sirpur Kagaznagar, Telangana, with guided help for NRIs abroad.",
  },

  hero: {
    title: "Documents, stamp paper and notary support in Sirpur Kagaznagar",
    subline: "Guided help for citizens across Telangana and NRIs abroad",
    primaryCta: { label: "Explore services", href: "/services" },
    secondaryCta: { label: "Check MeeSeva documents", href: "/meeseva-checklist" },
    quickActions: {
      heading: "Quick actions",
      items: [
        { label: "Stamp paper request", href: "/services/e-bond-paper" },
        { label: "Book notarisation", href: "/services/notarise-now" },
        { label: "Find an affidavit", href: "/documents/affidavits" },
      ],
    },
  },

  services: {
    heading: "What we can help with",
    intro:
      "Eight services, each with a plain explanation of what we do, what to bring and how fees work.",
    viewAll: { label: "See all services", href: "/services" },
  },

  howItWorks: {
    heading: "How it works",
    steps: [
      { title: "Choose a service", body: "Pick the service that matches what you need." },
      { title: "Share your details", body: "Fill in a short request form. No uploads, and no payment on the website." },
      { title: "We call you back", body: "We confirm the details, the fees and what to bring." },
      { title: "Visit the office or pay by secure link", body: "Come to our office, or pay a service charge through a secure payment link we send you." },
      { title: "Collect your document", body: "Collect it in person, or send an authorised representative." },
    ],
  },

  trust: {
    heading: "Facts you can check",
    intro: "These are details of our business that you can verify.",
    items: [
      {
        label: "Stamp vendor licence",
        value: `Licensed Non-Judicial Stamp Vendor, Licence No. ${orPending(SITE.stampVendorLicenceNo)}`,
      },
      { label: "Office", value: `${SITE.legalName}, ${SITE_ADDRESS_LINES.join(", ")}` },
      { label: "Hours", value: common.footer.hoursValue },
      { label: "Charges", value: "Government charges are shown separately from our service charges" },
    ],
  },

  nriBand: {
    heading: "Living abroad?",
    body: "Get guidance on affidavits, powers of attorney and relinquishment deeds, and on signing abroad before an Indian consular officer or a foreign notary.",
    cta: { label: "NRI services", href: "/nri-services" },
  },

  finder: {
    heading: "Find your document",
    body: "Search affidavit, deed and agreement titles, then request the one you need.",
    inputLabel: "Search 650+ document titles",
    submitLabel: "Search",
    action: "/documents",
    queryParam: "q",
  },

  faq: {
    heading: "Common questions",
    items: [
      {
        question: "Is this a government website?",
        answer:
          "No. Telangana eNotary is an independent private service run by Shree Krishna Non Judicial Stamp. It is not a website of the Government of India, the Government of Telangana, the Registration & Stamps Department, MeeSeva or any court.",
      },
      {
        question: "Can you notarise my document online?",
        answer:
          "No. Notarisation happens in person before a Notary appointed under the Notaries Act, 1952. We only help you book an appointment.",
      },
      {
        question: "How much does stamp paper cost?",
        answer:
          "Stamp paper is sold at its government face value by a licensed stamp vendor. Any service charge is shown separately and confirmed with you first. If you do not know which value you need, choose \u201cHelp me decide\u201d and we will guide you.",
      },
      {
        question: "Do I upload my documents?",
        answer:
          "No. This website has no uploads. Bring original documents to the office when we ask. Please do not enter Aadhaar, PAN or bank details in any form.",
      },
      {
        question: "Do I pay on the website?",
        answer:
          "No. We never take payment on this website. If a fee applies, we send a secure Razorpay payment link after we speak with you.",
      },
    ],
  },

  disclaimer: {
    heading: common.footer.disclaimerHeading,
    paragraphs: common.footer.disclaimer,
    link: common.footer.disclaimerLink,
  },
} as const satisfies HomeDictionary;
