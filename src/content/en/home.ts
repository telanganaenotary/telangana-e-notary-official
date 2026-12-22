import type { HomeDictionary } from "@/lib/i18n/types";

// Home page copy (docs/02 4.2, business positioning amendment and Amendment A2 in docs/11).
// Remote-assisted model: online enquiry, phone or WhatsApp call-back, a Razorpay payment link after
// the scope is confirmed, then soft copy and India Speed Post or courier delivery. No testimonials,
// ratings, user counts or superlatives (BCI Rule 36). Wherever notarisation is mentioned, it is in
// person before a Notary. The home page carries no legal business name and no street address: those
// live on /contact and /legal/* only. "Facts you can check" lives on /about.
// Icon names map to the dual-tone drawings in src/components/home/home-icons.tsx.

export const home = {
  meta: {
    title: "Legal documents, stamp paper and notary support across Telangana",
    description:
      "Remote help with stamp paper, affidavits, deeds, agreements, notary appointments and MeeSeva paperwork for working professionals across Telangana and NRIs abroad.",
  },

  // Client-confirmed H1 (2026-12-22, docs/11 Amendment A9), set in sentence case. "Doorstep" means
  // delivery only: signing and notarisation happen in person at a place and time agreed with the
  // customer, and hard copies go to addresses in India (legal/service-delivery.ts).
  hero: {
    eyebrow: "Across Telangana & for NRIs worldwide",
    // The H1 size in hero.tsx (H1_SIZE) is fitted to `titleHighlight`; re-measure it if either changes.
    // U+00A0 before the en dash keeps the dash on the line with "paperwork"; it looks identical.
    title: "Telangana legal paperwork\u00a0\u2013 at your doorstep.",
    titleHighlight: "at your doorstep.",
    // One sentence: the request steps (enquiry, call-back, payment, delivery) are on the File
    // movement note beside it (PAGE_PLAN-07 T3). It names the carrier, so "doorstep" is a concrete
    // promise; MeeSeva help is left out because it is not delivered. Client-approved 2026-12-22,
    // with the price ending in place of the suggested "professional, trustworthy" line (docs/11 A9).
    subline:
      "Stamp paper, affidavits, deeds and agreements, arranged over a call and sent to you by India Speed Post or courier, with the price confirmed before you pay.",
    // Shown as a note under the CTAs, above the fold on phones. docs/05: in person.
    notarisationNote: "Any notarisation is done in person before a Notary.",
    primaryCta: { label: "Explore services", href: "/services" },
    secondaryCta: { label: "Browse documents", href: "/documents" },
    assurances: [
      // U+2011 (non-breaking hyphen) keeps "call-back" on one line; it looks identical.
      { icon: "callback", label: "Phone & WhatsApp call\u2011back" },
      { icon: "payment", label: "Secure Razorpay payment link" },
      { icon: "delivery", label: "Speed Post or courier delivery, charged extra" },
    ],
    lifecycle: {
      label: "File movement",
      caption: "One request, from your enquiry to your door",
      steps: ["Online enquiry", "Team call-back", "Razorpay payment link", "Delivered to you"],
      facts: {
        stampPaper: {
          label: "Non-judicial stamp paper",
          unit: "face value",
          note: "No markup on stamp value. Our service fee is shown separately.",
        },
        nriDesk: {
          label: "NRI desk",
          countries: ["USA", "UAE", "UK", "Canada"],
          link: { label: "NRI services", href: "/nri-services" },
        },
      },
      // TODO(owner): confirm the stamp text (docs/11 §10.3) and the generic sheet titles.
      // `refChip` is the reference format itself, never a real-looking number (docs/11 §10.4).
      art: {
        sheetTitle: "AGREEMENT",
        affidavitTitle: "AFFIDAVIT",
        stampText: "DRAFT PREPARED",
        refChip: "Ref \u00b7 TEN-YYMMDD-XXXXX",
        // Words printed on the illustrated stamp paper (docs/11 D8). `words` must spell the highest
        // face value in src/data/stamp/denominations.ts (unit test). No "India", script or serials.
        stampPaper: { band: "NON-JUDICIAL", words: "ONE THOUSAND RUPEES" },
        // Words around the rubber-stamp impression on the desk behind the papers (owner choice,
        // 2026-12). Services only: never a government, department or place name, and no numbers.
        deskStamp: ["STAMP PAPER", "AFFIDAVITS", "DEEDS", "AGREEMENTS"],
      },
      // The toggle keeps one accessible name; `aria-pressed` carries the paused state. `play` is the
      // tooltip while paused.
      motion: { pause: "Pause animation", play: "Play animation" },
    },
  },

  services: {
    heading: "Services handled end-to-end",
    intro:
      "Nine services, each with a plain note on what we do, which papers we need and how fees work. Stamp duty is always shown at its government face value.",
    viewAll: { label: "Compare all 9 services and fees", href: "/services" },
    // One action per card (owner request, 2026-12). /services keeps the generic "Start request".
    ctas: {
      "e-bond-paper": "Request stamp paper",
      "notarise-now": "Book an appointment",
      "document-drafting": "Request a draft",
      affidavit: "Request an affidavit",
      "meeseva-application": "Check your documents",
      "legal-suggestion": "Request a consultation",
      "hire-an-advocate": "Send a request",
      "advocate-notice": "Request a notice",
      "pan-card": "Get PAN support",
    },
  },

  finder: {
    heading: "Find your document",
    body: "Search affidavit, deed and agreement titles, then request the one you need.",
    inputLabel: "Search document titles",
    placeholder: "e.g. rent, POA",
    submitLabel: "Search",
    action: "/documents",
    queryParam: "q",
    shortcutsLabel: "Quick starting points",
    shortcuts: [
      { icon: "rental", label: "Rental agreement", href: "/documents/agreements/rental-lease" },
      { icon: "power-of-attorney", label: "Power of attorney", href: "/documents/deeds/power-of-attorney" },
      { icon: "name-change", label: "Name change affidavit", href: "/documents/affidavits/identity-name-civil-status" },
      { icon: "property", label: "Property deeds", href: "/documents/deeds/property-land" },
      { icon: "land-records", label: "Revenue MeeSeva", href: "/meeseva-checklist/revenue" },
      { icon: "globe", label: "NRI affidavits", href: "/documents/affidavits/nri-overseas-consular" },
    ],
  },

  // The desk scene beside the steps (process-flow.tsx) is decorative and aria-hidden. Its words are
  // generic labels only: the reference is the format itself (docs/11 §10.4) and the fee memo shows no
  // amounts. TODO(owner): confirm the stamp text "CHECKED" (docs/11 §10.3 approved list).
  howItWorks: {
    eyebrow: "How it works",
    // Not "doorstep": the hero H1 already says it (docs/11 A9).
    heading: "From online enquiry to your door",
    intro:
      "You know the scope and the price before you pay. When a document needs notarisation, you sign in person before a Notary appointed under the Notaries Act, 1952, at a place and time we confirm with you.",
    steps: [
      {
        by: "You",
        title: "Send an enquiry",
        body: "Pick a service, document or checklist and send a short request. No uploads, no ID numbers.",
      },
      {
        by: "Our team",
        title: "We call you back",
        body: "A phone call in India, or a WhatsApp call or message if you live abroad.",
      },
      {
        by: "You",
        title: "Confirm and pay securely",
        body: "We confirm documents and price, then send a Razorpay link to your email and mobile.",
      },
      {
        by: "Our team",
        title: "We handle the work",
        body: "You share the documents securely. Our team and legal professionals take it from there.",
      },
      {
        by: "You",
        title: "Receive your documents",
        body: "Soft copy by email or WhatsApp. Hard copy by India Speed Post or courier, charges extra.",
      },
    ],
    highlights: [
      { icon: "payment", label: "Secure Razorpay payment link" },
      { icon: "soft-copy", label: "Soft copy by email or WhatsApp" },
      { icon: "delivery", label: "India Speed Post or courier dispatch, charges extra" },
    ],
    cta: { label: "Start a request", href: "/services" },
    scene: {
      enquiry: {
        title: "ENQUIRY",
        service: "Service",
        serviceValue: "Rental agreement",
        name: "Name",
        callback: "Call-back",
        consent: "Consent given",
        send: "Send",
        ref: "TEN-YYMMDD-XXXXX",
      },
      phone: { title: "TELEPHONE MESSAGE", india: "Phone call \u00b7 India", abroad: "WhatsApp \u00b7 abroad", callback: "Will call back" },
      fee: {
        title: "FEE MEMO",
        stampDuty: "Stamp duty",
        stampDutyValue: "face value",
        serviceCharge: "Service charge",
        serviceChargeValue: "shown separately",
        link: "Razorpay link sent",
      },
      document: { title: "AFFIDAVIT", stamp: "CHECKED" },
      dispatch: { label: "HARD COPY", carrier: "Speed Post \u00b7 Courier", softCopy: "Soft copy \u00b7 email or WhatsApp" },
    },
  },

  audiences: {
    heading: "Who we work with",
    professionals: {
      eyebrow: "Hyderabad & across Telangana",
      heading: "Built for busy workdays. Skip the office queue.",
      body: "Tell us what you need between meetings. Our team calls you back, prepares the papers and sends them to you.",
      points: [
        "A short online enquiry, with no uploads",
        "A call-back to confirm scope, documents and price",
        "Soft copy by email, hard copy by Speed Post or courier",
      ],
      cta: { label: "Start a request", href: "/services" },
      photoAlt: "A professional signing a document at a desk",
    },
    nri: {
      eyebrow: "NRIs living abroad",
      heading: "Telangana documentation without travelling to India",
      body: "We call you on WhatsApp at a time that suits your time zone, prepare the papers here and guide you on signing before an Indian consular officer or a foreign notary.",
      points: [
        "WhatsApp call-back in your time zone",
        "Affidavits, powers of attorney and relinquishment deeds",
        // Hard copies ship to addresses in India only (legal/service-delivery.ts, docs/11 A9).
        "Razorpay payment link; hard copy to an address in India",
      ],
      cta: { label: "Explore NRI services", href: "/nri-services" },
      photoAlt: "A person abroad on a video call about their documents",
      // The three named cities are examples. The chip and the unnamed dots show the service is worldwide.
      sceneLabels: { origin: "Hyderabad \u00b7 IST", worldwide: "Worldwide", cities: ["New York", "London", "Dubai"] },
    },
  },

  library: {
    heading: "Legal document formats ready to prepare",
    body: "Browse by type, open a category and request the title you need. The receiving office decides the format, so we check it with you first.",
    countTemplate: "{count} titles",
    kinds: [
      { kind: "affidavit", icon: "affidavit", label: "Affidavits", detail: "14 categories, India and NRI" },
      { kind: "deed", icon: "deed", label: "Deeds", detail: "Property, power of attorney, family" },
      { kind: "agreement", icon: "agreement", label: "Agreements", detail: "Rental, business, loan" },
      { kind: "nri", icon: "globe", label: "NRI formats", detail: "Deeds and agreements for NRIs" },
    ],
    cta: { label: "Open the document library", href: "/documents" },
    photoAlt: "A document folder and a courier envelope ready for dispatch",
  },

  meesevaHub: {
    heading: "9 MeeSeva document checklists",
    body: "Tick off what you already have before you apply. For anything missing, choose \u201cNeed help\u201d and our team calls you back.",
    demo: {
      caption: "How the checklist works",
      helpNote: "Need help? Our team calls you back",
      items: [
        { label: "Aadhaar card or identity proof", answer: "have" },
        { label: "Address proof", answer: "help" },
      ],
    },
    departmentsLabel: "Departments",
    departments: [
      { id: "revenue", icon: "land-records", label: "Revenue" },
      { id: "civil-supplies", icon: "ration", label: "Civil Supplies" },
      { id: "municipal-administration", icon: "municipal", label: "Municipal" },
      { id: "registration-stamps", icon: "registration", label: "Registration & Stamps" },
    ],
    cta: { label: "Open all 9 checklists", href: "/meeseva-checklist" },
  },

  faq: {
    heading: "Common questions",
    intro: "Still unsure? Write to us, or start a request and we will call you back.",
    emailLabel: "Email",
    cta: { label: "Start a request", href: "/services" },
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
