import { SITE, SITE_ADDRESS_LINES } from "@/data/site";
import type { LegalDocument } from "@/lib/i18n/types";

import { TERMS_VERSION } from "./versions";

// Terms of use (docs/05 7). Draft copy: a Telangana-enrolled advocate must review it before launch.
// Jurisdiction clause set by the owner to "Courts at Telangana" (2026-12); counsel may still refine it (docs/05 10 Q7).

export const terms = {
  version: TERMS_VERSION,
  title: "Terms of use",
  metaDescription:
    "The terms for using Telangana e-Notary: what our services cover, what we do not do, your responsibilities, fees, liability, and the law that applies.",
  updatedOn: "2026-12-26",
  sections: [
    {
      id: "about-these-terms",
      heading: "About these terms",
      paragraphs: [
        `${SITE.brand} is a brand of ${SITE.legalName} (proprietor ${SITE.proprietor}), ${SITE_ADDRESS_LINES.join(", ")}. By using this website or sending a request, you agree to these terms and to the Disclaimer and Privacy Notice.`,
      ],
    },
    {
      id: "our-services",
      heading: "What our services cover",
      paragraphs: [
        "We provide document preparation and application-assistance services, a catalogue of document titles, MeeSeva document checklists, a request to buy non-judicial stamp paper from a licensed stamp vendor, in-person notary appointment booking, and a way to send a request to independent advocates.",
        "This website only collects your request. We call you back to confirm the details, the documents needed and the price before you pay anything. We deliver soft copies by email or WhatsApp and hard copies by India Speed Post or courier.",
      ],
    },
    {
      id: "what-we-do-not-do",
      heading: "What we do not do",
      paragraphs: ["We are an independent private service."],
      bullets: [
        "We are not a government body, a MeeSeva portal, a court, a notary or a law firm.",
        "We do not notarise documents online. Notarial acts happen in person before a Notary appointed under the Notaries Act, 1952.",
        "We do not generate, print or issue stamp paper online.",
        "We do not give legal advice. Advice and representation come only from independent advocates, who agree their fees directly with you.",
        "We do not offer electronic signatures. Documents are signed by hand on paper.",
      ],
    },
    {
      id: "no-guarantee",
      heading: "No guarantee of outcome",
      paragraphs: [
        "Sending a request does not guarantee approval, registration, acceptance by an authority or any other outcome. Government departments, courts, banks and other authorities make their own decisions and set their own requirements. Timelines we mention are indicative only.",
      ],
    },
    {
      id: "your-responsibilities",
      heading: "Your responsibilities",
      paragraphs: ["When you send a request, you agree that:"],
      bullets: [
        "the details you give are true, complete and your own, or you have the right to give them;",
        "you are 18 or older;",
        "you will not enter Aadhaar, PAN, bank or health details in any form;",
        "you will check each document before you sign it, and you are responsible for what you sign; and",
        "you will share documents with our team only through the channel we confirm on the call-back, and not through any website form.",
      ],
    },
    {
      id: "fees-and-payments",
      heading: "Fees and payments",
      paragraphs: [
        "Government charges, such as stamp value, MeeSeva or department fees and registration fees, are paid at actuals and are not our income. Stamp paper is sold at its government face value.",
        "Our service charges are shown separately and confirmed with you before any payment. Advocate and notary fees are agreed and paid directly to them. Secure online payment via Razorpay link sent after consultation and scope confirmation, to your registered email and mobile number. There is no payment step on this website.",
        "Soft copy shared online; hard copy dispatched via India Speed Post or courier (delivery charges extra). Delivery is covered in the Service delivery policy.",
        "Refunds and cancellations are covered in the Refund and cancellation policy.",
      ],
    },
    {
      id: "third-parties",
      heading: "Independent advocates, notaries and authorities",
      paragraphs: [
        "Advocates and notaries are independent professionals. They decide whether to accept your request, and they are responsible for their own work. We do not rank or recommend them. Links to government websites lead to sites we do not control.",
      ],
    },
    {
      id: "limitation-of-liability",
      heading: "Limitation of liability",
      paragraphs: [
        "To the extent the law allows, we are not liable for a loss that arises from information you gave incorrectly, from an authority\u2019s decision, from delay outside our control, or from your use of a draft without checking it. Nothing in these terms limits any right you have under the Consumer Protection Act, 2019 or any other law that cannot be excluded.",
        "Our total liability for a service is limited to the service charge you paid us for it, except where the law does not allow such a limit.",
      ],
    },
    {
      id: "website-content",
      heading: "Website content",
      paragraphs: [
        "The text and design of this website belong to " + SITE.legalName + ". You may read it and share a link to it. Please do not copy it in bulk or present it as your own. Catalogue titles and checklists are general guidance and are not legal advice.",
      ],
    },
    {
      id: "privacy",
      heading: "Your personal data",
      paragraphs: ["We handle your personal data as described in the Privacy Notice."],
    },
    {
      id: "changes",
      heading: "Changes to these terms",
      paragraphs: [
        `We may update these terms. The version and date shown on this page identify the current text. This is version ${TERMS_VERSION}.`,
      ],
    },
    {
      id: "governing-law",
      heading: "Governing law and courts",
      paragraphs: [
        "These terms are governed by the laws of India. The Courts at Telangana have jurisdiction over any dispute, subject to any right you have under consumer protection law to approach a Consumer Commission where you live or work.",
      ],
    },
    {
      id: "contact",
      heading: "Contact",
      paragraphs: [
        `Questions about these terms: ${SITE.email.support}. For complaints, write to the same address or use the Grievance page.`,
      ],
    },
  ],
} as const satisfies LegalDocument;
