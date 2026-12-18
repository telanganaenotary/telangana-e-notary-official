// Static content for the 8 core services (docs/03 A3 fallback contract).
//
// 1. Served whenever Sanity is unconfigured, unreachable, or holds a missing or invalid document.
// 2. Seed source: scripts/seed-core-services.ts writes each entry with createIfNotExists, so a re-run
//    never overwrites owner edits. `sanity exec` loads this file directly, so it uses RELATIVE imports
//    only (no `@/` alias).
// 3. Every fee line is `on_request` until the owner confirms prices, so no unverified price is public.
// 4. Copy rules apply (BCI Rule 36, government affiliation): no superlatives, no "official" claims.
//    scripts/check-forbidden.mjs scans this file.

import type { CoreServiceContent, FeeLine, FaqItem, PortableTextBlock, ProofItem } from "../lib/domain/services/content-schema";
import type { ServiceKey } from "../lib/domain/services/keys";

type FallbackEntry = Omit<CoreServiceContent, "source">;

function paragraphs(key: ServiceKey, texts: readonly string[]): PortableTextBlock[] {
  return texts.map((text, index) => ({
    _type: "block",
    _key: `${key}-p${index + 1}`,
    style: "normal",
    markDefs: [],
    children: [{ _type: "span", _key: `${key}-p${index + 1}-s1`, text, marks: [] }],
  }));
}

const FEE_NOTE =
  "Government charges are paid at actuals and are not our income. Our service charge is confirmed with you before any payment. We never take payment on this website.";

const government = (label: string, note?: string): FeeLine => ({
  label,
  payableTo: "government",
  amountType: "on_request",
  ...(note ? { note } : {}),
});
const operator = (label: string, note?: string): FeeLine => ({
  label,
  payableTo: "operator",
  amountType: "on_request",
  ...(note ? { note } : {}),
});
const advocateFee = (label: string, note?: string): FeeLine => ({
  label,
  payableTo: "advocate",
  amountType: "on_request",
  ...(note ? { note } : {}),
});

const usually = (label: string, note?: string): ProofItem => ({ label, necessity: "usually", ...(note ? { note } : {}) });
const ifApplicable = (label: string, note?: string): ProofItem => ({
  label,
  necessity: "if_applicable",
  ...(note ? { note } : {}),
});

const faq = (question: string, answer: string): FaqItem => ({ question, answer });

export const SERVICES_FALLBACK: Readonly<Record<ServiceKey, FallbackEntry>> = {
  "e-bond-paper": {
    key: "e-bond-paper",
    slug: "e-bond-paper",
    title: "Generate e-Bond Paper",
    shortDescription:
      "Request non-judicial stamp paper from a licensed stamp vendor. Stamp paper is not generated online.",
    description: paragraphs("e-bond-paper", [
      "Send us a request with the details of your document and the stamp value you need. We call you to confirm the details before anything is issued.",
      "Stamp paper is sold at its government face value by a licensed stamp vendor. You or your authorised representative collect it in person at our office in Sirpur Kagaznagar.",
      "If you are not sure which stamp value your document needs, choose \u201cHelp me decide\u201d and we will go through it with you.",
    ]),
    turnaround: { label: "Usually within one working day after we confirm the details", typicalWorkingDays: 1 },
    feeGuidance: [
      government("Stamp paper value", "Face value, paid at actuals"),
      operator("Service charge", "Confirmed with you before payment"),
    ],
    feeNote: FEE_NOTE,
    requiredProofs: [
      usually("Identity proof of the person buying the stamp paper"),
      usually("Name and address details of the parties to the document"),
      ifApplicable("Authorisation letter", "Needed if a representative collects the stamp paper"),
    ],
    faqs: [
      faq(
        "Is stamp paper generated online?",
        "No. Stamp paper is sold by a licensed stamp vendor and collected in person or by your authorised representative.",
      ),
      faq(
        "How do I know which stamp value I need?",
        "It depends on your document and the applicable Telangana stamp law. Choose \u201cHelp me decide\u201d and we will confirm it with you.",
      ),
    ],
    isActive: true,
    displayOrder: 1,
    seo: {
      title: "Stamp paper in Sirpur Kagaznagar",
      description:
        "Request non-judicial stamp paper from a licensed stamp vendor in Sirpur Kagaznagar. Collect it in person. Stamp paper is not generated online.",
    },
  },

  "notarise-now": {
    key: "notarise-now",
    slug: "notarise-now",
    title: "Notarise Now",
    shortDescription: "Book an in-person notarisation appointment. Documents are not notarised online.",
    description: paragraphs("notarise-now", [
      "Tell us what you need notarised and when you can visit. We call you to confirm an appointment.",
      "Notarisation happens in person, before a Notary appointed under the Notaries Act, 1952. The Notary verifies your identity and records the act in the notarial register.",
      "Everyone who signs the document must be present with their original identity proof.",
    ]),
    turnaround: { label: "Appointment confirmed by phone, usually the same working day", typicalWorkingDays: 1 },
    feeGuidance: [
      government("Stamp paper value, if the document needs it", "Paid at actuals"),
      operator("Service charge", "Confirmed with you before payment"),
      { label: "Notary fee", payableTo: "notary", amountType: "on_request", note: "Charged by the Notary" },
    ],
    feeNote: FEE_NOTE,
    requiredProofs: [
      usually("Original document to be notarised"),
      usually("Original photo identity proof of every signatory"),
      ifApplicable("Witness details", "Needed only if the document requires witnesses"),
    ],
    faqs: [
      faq("Can my document be notarised online?", "No. This website only books an appointment. The Notary acts in person."),
      faq(
        "Should I sign the document before I come?",
        "Please bring it unsigned unless we tell you otherwise. The Notary may need to see you sign.",
      ),
    ],
    isActive: true,
    displayOrder: 2,
    seo: {
      title: "Notary appointment in Sirpur Kagaznagar",
      description:
        "Book an in-person notarisation appointment in Sirpur Kagaznagar, Komaram Bheem Asifabad. Documents are not notarised online.",
    },
  },

  "document-drafting": {
    key: "document-drafting",
    slug: "document-drafting",
    title: "Generate Document",
    shortDescription:
      "Draft preparation for more than 150 deeds and agreements, plus 20 NRI document titles.",
    description: paragraphs("document-drafting", [
      "Choose a deed or agreement from the catalogue, or tell us what you need. We prepare a draft from the details you give us.",
      "Some documents must be executed on stamp paper, signed by hand and registered at the Sub-Registrar office. We tell you what applies to yours.",
      "For complex matters, please consult an advocate. We can pass your request to an independent advocate if you ask.",
    ]),
    turnaround: { label: "Draft usually within two working days of receiving your details", typicalWorkingDays: 2 },
    feeGuidance: [
      operator("Drafting charge", "Depends on the document and is confirmed with you first"),
      government("Stamp paper and registration fees, if applicable", "Paid at actuals"),
    ],
    feeNote: FEE_NOTE,
    requiredProofs: [
      usually("Names, addresses and relationship of all parties"),
      usually("Key terms: amounts, dates, duration, property or asset details"),
      ifApplicable("Identity details of witnesses"),
      ifApplicable("Property documents", "Needed for sale, lease or mortgage drafts"),
    ],
    faqs: [
      faq(
        "Is the draft ready to sign?",
        "Not always. Some documents need stamp paper, handwritten signatures or registration. We confirm the steps for your document.",
      ),
      faq(
        "Are electronic signatures valid?",
        "Not for powers of attorney, wills, trusts or property sale and conveyance documents. These need handwritten signatures.",
      ),
    ],
    isActive: true,
    displayOrder: 3,
    seo: {
      title: "Deed and agreement drafting in Telangana",
      description:
        "Draft preparation for 150+ deeds and agreements and 20 NRI titles from Sirpur Kagaznagar. We confirm stamp and registration steps with you.",
    },
  },

  affidavit: {
    key: "affidavit",
    slug: "affidavit",
    title: "Affidavit",
    shortDescription: "Affidavit preparation for more than 300 India and NRI titles across 14 categories.",
    description: paragraphs("affidavit", [
      "Pick an affidavit title from the catalogue, or describe what you need. We prepare the draft from your facts.",
      "An affidavit is a sworn statement of facts. The authority that receives it decides the format and the stamp paper value it accepts, so please tell us where it will be used.",
      "Making a false statement on oath is an offence. Please check every detail before you sign.",
    ]),
    turnaround: { label: "Usually the same working day once your details are complete", typicalWorkingDays: 1 },
    feeGuidance: [
      operator("Drafting charge", "Confirmed with you before payment"),
      government("Stamp paper value, if required", "Paid at actuals"),
      { label: "Notary fee, if notarised", payableTo: "notary", amountType: "on_request", note: "Charged by the Notary" },
    ],
    feeNote: FEE_NOTE,
    requiredProofs: [
      usually("Identity proof of the person making the statement"),
      usually("Documents that support the facts you state"),
      ifApplicable("Name of the authority that will receive the affidavit"),
    ],
    faqs: [
      faq(
        "Does an affidavit replace a certificate?",
        "No. It is a sworn statement. It does not by itself create legal rights or replace a certificate or court order.",
      ),
      faq("Which stamp paper do I need?", "The receiving authority decides. We confirm the value with you before we begin."),
    ],
    isActive: true,
    displayOrder: 4,
    seo: {
      title: "Affidavit preparation in Sirpur Kagaznagar",
      description:
        "Affidavit drafting for 300+ India and NRI titles in 14 categories. Tell us where it will be used and we confirm the format and stamp value.",
    },
  },

  "meeseva-application": {
    key: "meeseva-application",
    slug: "meeseva-application",
    title: "MeeSeva Application",
    shortDescription:
      "Paperwork help for 9 departments. Applications are filed through official MeeSeva channels.",
    description: paragraphs("meeseva-application", [
      "Choose a department and service, and tick the documents you already have. We help you prepare the rest.",
      "We help you prepare documents for MeeSeva services. Applications are filed through official MeeSeva channels, and the department concerned decides the outcome.",
      "Requirements can change. The live MeeSeva screen is final.",
    ]),
    turnaround: { label: "Document preparation usually takes one working day", typicalWorkingDays: 1 },
    feeGuidance: [
      government("Department or MeeSeva fee", "Paid at actuals"),
      operator("Service charge", "Confirmed with you before payment"),
    ],
    feeNote: FEE_NOTE,
    requiredProofs: [
      usually("Identity proof of the applicant"),
      usually("Address proof"),
      ifApplicable("Supporting documents for the chosen service", "Shown on the department checklist"),
    ],
    faqs: [
      faq(
        "Do you decide whether my application is approved?",
        "No. The department concerned decides. We help with paperwork only.",
      ),
      faq("Are the checklists always current?", "They are a guide. Requirements can change, and the live MeeSeva screen is final."),
    ],
    isActive: true,
    displayOrder: 5,
    seo: {
      title: "MeeSeva paperwork help in Sirpur Kagaznagar",
      description:
        "Document checklists and paperwork help for 9 MeeSeva departments. Applications are filed through official MeeSeva channels.",
    },
  },

  "legal-suggestion": {
    key: "legal-suggestion",
    slug: "legal-suggestion",
    title: "Legal Suggestion",
    shortDescription:
      "Request a consultation with an independent advocate. This is not legal advice from Telangana eNotary.",
    description: paragraphs("legal-suggestion", [
      "Tell us briefly what your question is about. We pass your request to an independent advocate.",
      "The advocate decides whether to accept it. Any advice is given by the advocate after they accept your request, not by Telangana eNotary.",
      "Telangana eNotary is not a law firm and does not provide legal services.",
    ]),
    turnaround: { label: "The advocate or our office usually responds within two working days", typicalWorkingDays: 2 },
    feeGuidance: [advocateFee("Advocate consultation fee", "Agreed directly with the advocate")],
    feeNote: "Fees are agreed directly between you and the advocate. We do not take payment on this website.",
    requiredProofs: [
      usually("A short summary of your question"),
      ifApplicable("Documents related to the matter", "Bring originals to the office. Do not send copies online."),
    ],
    faqs: [
      faq("Is this legal advice?", "No. It is a request to consult an independent advocate. Advice comes from the advocate."),
      faq("Will an advocate definitely take my request?", "Not always. Each advocate decides whether to accept a request."),
    ],
    isActive: true,
    displayOrder: 6,
    seo: {
      title: "Consult an independent advocate",
      description:
        "Request a consultation with an independent advocate. Telangana eNotary is not a law firm, and this is not legal advice.",
    },
  },

  "hire-an-advocate": {
    key: "hire-an-advocate",
    slug: "hire-an-advocate",
    title: "Hire an Advocate",
    shortDescription:
      "Connect with an independent advocate. We do not rate, rank or recommend advocates.",
    description: paragraphs("hire-an-advocate", [
      "Describe the kind of matter and the help you need. We pass your request to an independent advocate enrolled with a State Bar Council.",
      "The advocate decides whether to accept it and agrees fees directly with you. A relationship with the advocate begins only when they accept.",
      "Telangana eNotary is not a law firm. We do not rank or recommend advocates.",
    ]),
    turnaround: { label: "Usually a response within two working days", typicalWorkingDays: 2 },
    feeGuidance: [advocateFee("Advocate professional fee", "Agreed directly with the advocate")],
    feeNote: "Fees are agreed directly between you and the advocate. We do not take payment on this website.",
    requiredProofs: [
      usually("A short description of the matter"),
      ifApplicable("Documents related to the matter", "Bring originals to the office. Do not send copies online."),
    ],
    faqs: [
      faq("Can you choose an advocate for me?", "We pass your request to an independent advocate. We do not rank or recommend advocates."),
      faq("Who sets the fees?", "The advocate agrees fees directly with you. We do not set them."),
    ],
    isActive: true,
    displayOrder: 7,
    seo: {
      title: "Connect with an independent advocate",
      description:
        "Send a request to an independent advocate enrolled with a State Bar Council. No ratings or rankings. Fees are agreed with the advocate.",
    },
  },

  "advocate-notice": {
    key: "advocate-notice",
    slug: "advocate-notice",
    title: "General Notice by Advocate",
    shortDescription:
      "Legal or public notice drafted and issued only by an advocate after their review of your facts.",
    description: paragraphs("advocate-notice", [
      "Tell us about the matter and who the notice is for. We pass your request to an independent advocate.",
      "The notice is drafted, signed and issued only by the advocate, after reviewing your facts and documents, and only after you approve the final text.",
      "Statutory time limits may apply. The advocate will confirm them for your matter.",
    ]),
    turnaround: { label: "Timing depends on the advocate and the facts of the matter" },
    feeGuidance: [advocateFee("Advocate fee for the notice", "Agreed directly with the advocate")],
    feeNote: "Fees are agreed directly between you and the advocate. We do not take payment on this website.",
    requiredProofs: [
      usually("Details of the person or organisation the notice is for"),
      usually("A summary of the facts, with dates"),
      ifApplicable("Supporting documents", "Bring originals to the office. Do not send copies online."),
    ],
    faqs: [
      faq("Who issues the notice?", "Only the advocate. Telangana eNotary does not draft or issue legal notices."),
      faq("Do I see the notice before it is sent?", "Yes. The advocate issues it only after you approve the final text."),
    ],
    isActive: true,
    displayOrder: 8,
    seo: {
      title: "Legal or public notice by an advocate",
      description:
        "Request a legal or public notice drafted and issued by an independent advocate after reviewing your facts. You approve the final text.",
    },
  },
};
