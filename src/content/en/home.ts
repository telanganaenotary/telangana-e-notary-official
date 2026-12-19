import type { HomeDictionary } from "@/lib/i18n/types";

// Home page copy (docs/02 4.2, business positioning amendment in docs/11). Remote-assisted model:
// online enquiry, phone or WhatsApp call-back, a Razorpay payment link after the scope is confirmed,
// then soft copy and India Speed Post or courier delivery. No testimonials, ratings, counts or
// superlatives (BCI Rule 36). The home page carries no legal business name and no street address:
// those live on /contact and /legal/* only. "Facts you can check" lives on /about.

export const home = {
  meta: {
    title: "Legal documents, stamp paper and notary support across Telangana",
    description:
      "Remote help with stamp paper, affidavits, deeds, agreements, notary appointments and MeeSeva paperwork for working professionals across Telangana and NRIs abroad.",
  },

  hero: {
    title: "Documents, stamp paper and notary support across Telangana",
    subline: "Remote help for working professionals in every district and for NRIs abroad",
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
    // Decorative illustration text (docs/11 §10.3, §10.4). TODO(owner): confirm the stamp text.
    art: {
      affidavitTitle: "AFFIDAVIT",
      agreementTitle: "AGREEMENT",
      stampText: "READY FOR NOTARY",
    },
  },

  services: {
    heading: "What we can help with",
    intro:
      "Eight services, each with a plain explanation of what we do, which documents we need and how fees work.",
    viewAll: { label: "See all services", href: "/services" },
  },

  howItWorks: {
    heading: "How it works",
    steps: [
      {
        title: "Send an enquiry",
        body: "Choose a service, a document format or a MeeSeva checklist and send a short request. No uploads and no ID numbers.",
      },
      {
        title: "We call you back",
        body: "Our team or a legal professional calls you: a phone call in India, or a WhatsApp call or message if you live abroad.",
      },
      {
        title: "Confirm and pay securely",
        body: "We confirm the documents needed and the price, then send a secure Razorpay payment link to your email and mobile.",
      },
      {
        title: "We handle the work",
        body: "You share the required documents securely with our team. Our team and legal professionals take the work from there.",
      },
      {
        title: "Receive your documents",
        body: "Soft copy by email or WhatsApp, and hard copy by India Speed Post or courier to your address. Delivery charges are extra.",
      },
    ],
  },

  nriBand: {
    heading: "Living abroad?",
    body: "We call you on WhatsApp at a time that suits your time zone, and guide you on affidavits, powers of attorney and relinquishment deeds, and on signing before an Indian consular officer or a foreign notary.",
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
          "No. Telangana e-Notary is an independent private service. It is not a website of the Government of India, the Government of Telangana, the Registration & Stamps Department, MeeSeva or any court.",
      },
      {
        question: "Do I need to visit an office?",
        answer:
          "Usually not. We work remotely with people across Telangana and NRIs abroad: you send an enquiry, we call you back, and we deliver the finished documents. Notarisation is the exception: every signatory appears in person before the Notary, at a place and time we confirm with you.",
      },
      {
        question: "Can you notarise my document online?",
        answer:
          "No. Notarisation happens in person before a Notary appointed under the Notaries Act, 1952. We prepare the papers and book the appointment for you.",
      },
      {
        question: "How do I pay?",
        answer:
          "Secure online payment via Razorpay link sent after consultation and scope confirmation. The link goes to your registered email and mobile number. There is no payment step in the enquiry form.",
      },
      {
        question: "How do I share my documents?",
        answer:
          "Not in the enquiry form, which has no uploads. After your call-back, our team tells you which documents are needed and how to share them securely. Please do not enter Aadhaar, PAN or bank details in any form.",
      },
      {
        question: "How will I receive my documents?",
        answer:
          "Soft copy shared online, by email or WhatsApp; hard copy dispatched via India Speed Post or courier to your address (delivery charges extra). Stamp paper is sold at its government face value by a licensed stamp vendor, and any service charge is shown separately.",
      },
    ],
  },
} as const satisfies HomeDictionary;
