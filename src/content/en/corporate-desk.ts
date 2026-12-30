import { SITE } from "@/data/site";
import type { CorporateDeskDictionary } from "@/lib/i18n/types";

/** Support hours from the one site constant, for example "Monday to Saturday, 10:00 to 21:00 IST". */
const SUPPORT_HOURS = `${SITE.hours.days}, ${SITE.hours.opens} to ${SITE.hours.closes} IST`;

// Corporate & Business Documentation Desk (/corporate-desk). Built from the approved "Corporate Legal
// Culture & Service Guide". Neutral, BCI Rule 36 safe wording: no superlatives, rankings or client
// logos, no "legal advice". Notarisation is always in person before an appointed Notary. The page is
// standalone: not in the header or footer. It is linked from the home page teaser, listed in the sitemap and indexable.

export const corporateDesk = {
  meta: {
    title: "Corporate & Business Documentation Desk",
    description:
      "Stamp paper, in-person notarisation and independent advocate requests for businesses in Hyderabad and across Telangana: tenders, leases and contracts.",
  },
  /** Service name in emails and WhatsApp alerts (not one of the 9 core service labels). */
  enquiryLabel: "Corporate Legal Desk",
  kicker: "For businesses",
  title: "Corporate & Business Documentation Desk",
  lead: "Documentation support for startups, SMEs and established companies in Hyderabad and across Telangana. We help with the papers that leave your company: stamp paper, in-person notarisation and requests to independent advocates.",
  boundary: {
    heading: "What stays inside the company, and what does not",
    intro:
      "Day-to-day management and HR actions run on official email, your HRMS and signed letterhead. Stamp paper, notarisation and an advocate matter when a document goes to a government body, bank, landlord, vendor, client or court.",
    internalHeading: "Handled internally",
    internalItems: [
      "Manager warnings and PIP letters",
      "HR show-cause notices and termination emails",
      "Offer letters, appraisals and policies",
      "Routine internal escalations",
    ],
    externalHeading: "Needs stamp paper, a Notary or an advocate",
    externalItems: [
      "Government, PSU and GeM tender affidavits and powers of attorney",
      "Office leases, vendor agreements and NDAs",
      "Bank, ROC, GST and signatory affidavits",
      "External legal notices for dues or breach",
    ],
  },
  groups: [
    {
      id: "corporate-tenders",
      heading: "Government tenders, GeM and PSU bids",
      intro: "Tender deadlines are tight. Requirements differ by tender, so we check the Notice Inviting Tender with you before drafting.",
      items: [
        { label: "Power of attorney for an authorised signatory", value: "On non-judicial stamp paper and notarised in person, with a board resolution on company letterhead." },
        { label: "Indemnity bonds", value: "On non-judicial stamp paper under the Telangana stamp schedule, notarised with witnesses where the tender asks for it." },
        { label: "Non-blacklisting and compliance affidavits", value: "Prepared on stamp paper and notarised when the tender specifies a notarised affidavit." },
        { label: "Joint venture and consortium agreements", value: "Executed on stamp paper, with each partner company's authorised signatory present for notarisation." },
      ],
    },
    {
      id: "corporate-operations",
      heading: "Business setup, offices and operations",
      intro: "Office growth, banking and asset management create regular stamping and notarisation needs.",
      items: [
        { label: "Commercial leases and rent agreements", value: "Offices, warehouses and co-working space. Terms above 11 months need sub-registrar registration." },
        { label: "Partnership deeds and LLP agreements", value: "Stamp duty follows the Telangana schedule. An independent advocate can draft on request." },
        { label: "Bank and government signatory affidavits", value: "Special powers of attorney and declarations for credit facilities, signatory changes and filings." },
        { label: "Fleet and asset affidavits", value: "Vehicle transfer, lost RC, hypothecation removal and insurance claim affidavits for company vehicles." },
      ],
    },
    {
      id: "corporate-contracts",
      heading: "Commercial contracts and vendor paperwork",
      intro: "Companies without an in-house legal team often need stamped, witnessed contracts.",
      items: [
        { label: "Master service agreements and vendor contracts", value: "Drafted or reviewed by an independent advocate, then executed on stamp paper with witnesses." },
        { label: "Non-disclosure agreements", value: "Stamped when sharing pricing, client data or intellectual property with agencies, contractors or partners." },
        { label: "Franchise, dealership and loan agreements", value: "Higher-value deeds that need structured drafting and state stamp duty." },
      ],
    },
    {
      id: "corporate-notices",
      heading: "External notices and escalations",
      intro: "When business emails and follow-ups do not resolve a matter, an enrolled advocate can issue a formal notice. The notice is drafted and issued only by the advocate after their own review.",
      items: [
        { label: "Payment recovery and cheque bounce notices", value: "For unpaid invoices and dishonoured cheques, including notices under Section 138 of the Negotiable Instruments Act." },
        { label: "Breach of contract or NDA notices", value: "For a vendor, ex-partner or other party that defaults or misuses confidential data." },
        { label: "Public and general notices", value: "For a partner's exit, a revoked signatory's powers or misplaced property documents." },
      ],
    },
  ],
  hrExceptions: {
    heading: "HR matters that do need stamp paper or an advocate",
    intro: "Routine HR actions stay on email. Only a few situations need external paperwork.",
    items: [
      { label: "Training or service indemnity bonds", value: "Executed on stamp paper when the company sponsors costly training or certification." },
      { label: "Disputed exit settlements and release deeds", value: "Drafted by an advocate when a senior exit involves severance and a waiver of claims." },
      { label: "Absconding employee with company assets or data", value: "An advocate can issue a notice for return of laptops or protection of data." },
      { label: "Labour court or statutory disputes", value: "An advocate can review HR policy or respond to wrongful termination, PF or ESIC claims." },
    ],
  },
  how: {
    heading: "How it works",
    paragraphs: [
      `Send an enquiry and tell us what the document is for. Our team calls you back during support hours (${SUPPORT_HOURS}) to confirm the requirement, the supporting documents and the price.`,
      "Stamp paper is supplied through a licensed stamp vendor at government face value, with any service charge shown separately. Notarisation happens in person before a Notary appointed under the Notaries Act, 1952. There is no online or remote notarisation.",
      "Where applicable, completed documents are sent by India Speed Post or courier (delivery charges extra), and a soft copy is shared by email.",
    ],
  },
  pillars: {
    heading: "Three kinds of external work",
    intro: "Every corporate request below falls into one of these three. Many need more than one.",
    items: [
      { title: "Non-Judicial Stamp Paper", body: "Supplied through a licensed stamp vendor at government face value.", examples: "e-Bond, commercial leases, NDAs, tender bonds" },
      { title: "In-Person Notarisation", body: "Completed in person before a Notary appointed under the Notaries Act, 1952.", examples: "Tender affidavits, authorised signatory powers of attorney, fleet and asset declarations" },
      { title: "Independent Advocate Desk", body: "Requests are routed to independent advocates, who give their own advice.", examples: "Contract drafting and review, formal legal notices, high-stakes escalations" },
    ],
  },
  matrix: {
    heading: "Who needs what",
    intro: "A quick reference for which paperwork stays inside the company and which goes outside.",
    caption: "Department-by-department reference: what stays internal, what needs external legal or stamping work, and typical documents.",
    columns: {
      department: "Department",
      internal: "Stays Internal (Email / HRMS)",
      external: "External Legal & Stamping Need",
      documents: "Typical Documents",
    },
    rows: [
      {
        department: "Procurement & Sales",
        internal: "Routine quotes, purchase orders, vendor follow-ups, internal approvals",
        external: "Tender compliance affidavits, notarised PoAs, stamped B2B agreements",
        documents: "GeM/PSU non-blacklisting affidavits, Indemnity Bonds, JV agreements, Vendor MSAs, NDAs",
      },
      {
        department: "Admin & Operations",
        internal: "Office rules, facility emails, shift schedules, vendor tickets",
        external: "Property leasing, statutory NOCs, commercial vehicle paperwork",
        documents: "Commercial office leases, warehouse rent agreements, lost RC / fleet transfer affidavits",
      },
      {
        department: "Founders & Finance",
        internal: "Board meeting invites, internal budgets, payment reminders",
        external: "Entity deeds, bank signatory authorisations, formal payment recovery",
        documents: "Partnership/LLP deeds, Bank PoAs, Advocate recovery notices, Cheque bounce notices",
      },
      {
        department: "HR & People Ops",
        internal: "Warnings, PIPs, show-cause emails, offer letters, routine terminations",
        external: "Only high-stakes exceptions involving bonds, exits, or unreturned assets",
        documents: "Training indemnity bonds, disputed exit settlement deeds, advocate asset-recovery notices",
      },
    ],
  },
  faq: {
    heading: "Before you send an enquiry",
    items: [
      {
        question: "Is any notarisation done online?",
        answer: "No. Every notarial act is completed in person before a Notary appointed under the Notaries Act, 1952. We do not offer online or remote notarisation.",
      },
      {
        question: "When should we share company documents?",
        answer: "Please do not attach or send confidential documents with the enquiry. Share them only after the confirmation call, through the channel we confirm on that call.",
      },
      {
        question: "What does this desk cover?",
        answer: "External documentation: stamp paper, in-person notarisation and routing to independent advocates. It does not cover routine internal HR warnings, templates or policies, which stay on your company email and HRMS.",
      },
    ],
  },
  hero: {
    primary: { label: "Send a corporate enquiry", href: "#corporate-enquiry" },
    secondary: { label: "See all services", href: "/services" },
  },
  enquiry: {
    heading: "Send a corporate enquiry",
    intro: "Tell us the company, the requirement and a work email. We call you back during support hours. Please do not include confidential documents or identity numbers here.",
    start: "Start the enquiry",
    fields: {
      companyName: { label: "Company name", hint: "The legal or trading name of the business." },
      roleDepartment: { label: "Your role or department" },
      requirementCategory: { label: "Requirement category" },
      city: { label: "City or location", hint: "For example Hyderabad, Warangal or another Telangana town." },
      requirement: { label: "Brief requirement", hint: "A few lines on the document, the deadline and who must sign. Do not include confidential details." },
    },
    roles: {
      founder_director: "Founder / Director",
      legal_compliance: "Legal / Compliance",
      procurement_sales: "Procurement / Sales",
      admin_operations: "Admin / Operations",
      hr_people_ops: "HR / People Ops",
      finance: "Finance",
      other: "Other",
    },
    requirements: {
      tenders_gem_psu: "Government Tenders, GeM & PSU Paperwork",
      leases_operations: "Commercial Leases & Operations",
      b2b_contracts_stamping: "B2B Contracts & Stamping",
      external_legal_notices: "External Legal Notices",
      hr_high_stakes: "HR High-Stakes Exceptions",
      other_corporate: "Other Corporate Documentation",
    },
  },
  jsonLd: {
    name: "Corporate & Business Documentation Desk",
    description:
      "Stamp paper, in-person notarisation and independent advocate requests for businesses in Hyderabad and across Telangana.",
  },
  /** Home page teaser (src/components/home/corporate-desk-teaser.tsx): one heading, two sentences, one link. */
  teaser: {
    heading: "Corporate",
    headingHighlight: "Legal Desk",
    body: "Tender affidavits, commercial leases, vendor contracts and signatory paperwork for businesses in Hyderabad and across Telangana. Notarisation happens in person before a Notary appointed under the Notaries Act, 1952.",
    ctaLabel: "Explore Corporate Legal Desk",
    /** Also the /corporate-desk hero visual. */
    image: {
      src: "/corporate-desk-hero.webp",
      width: 2481,
      height: 1414,
      alt: "A navy document folder labelled Corporate Legal Desk on an office desk, with stamp paper, a pen and a tablet, in front of a window overlooking a city.",
    },
  },
  notices: {
    heading: "Please note",
    items: [
      "Telangana e-Notary is an independent private service. It is not a law firm and does not give legal advice.",
      "Advocate requests are routed to independent advocates. We do not rank or recommend advocates.",
      "Final document requirements depend on the receiving authority, the tender and the facts of your case.",
    ],
  },
} as const satisfies CorporateDeskDictionary;
