import type { ServicesStaticDictionary } from "@/lib/i18n/types";

// Static per-service copy (docs/05 2.3 to 2.6; sub-labels from product.md). Code only: the CMS
// cannot edit or remove it. Statutory notes are rendered by StatutoryNote under each H1.

export const servicesStatic = {
  index: {
    meta: {
      title: "Our services",
      description:
        "Stamp paper, notary appointments, drafting, affidavits, MeeSeva paperwork, NSDL PAN support and advocate requests, handled remotely across Telangana and for NRIs.",
    },
    title: "Our services",
    intro:
      "Choose the service you need. Each page explains what we do, which documents we need and how fees work. We call you back to confirm the details and the price before you pay.",
  },

  services: {
    "e-bond-paper": {
      photoAlt: "A stack of non-judicial stamp paper beside a pen and a kraft envelope on a wooden desk",
      cardTag: "{min}\u2013{max}",
      subLabel: "Request non-judicial stamp paper from a licensed stamp vendor. Not generated online.",
      statutoryNote:
        "Non-judicial stamp paper is a physical paper sold at its government face value by a licensed stamp vendor, in the purchaser\u2019s name. We dispatch it by India Speed Post or courier (delivery charges extra), or you or your authorised representative can collect it. We do not generate or print stamp paper online. The correct stamp value depends on your document and the applicable Telangana stamp law. If you are unsure, choose \u201cHelp me decide\u201d.",
    },
    "notarise-now": {
      photoAlt: "A hand pressing a wooden notary stamp onto a signed document, with an ink pad on the desk",
      cardTag: "In-person only",
      subLabel: "Book in-person notarisation. No online notarisation.",
      statutoryNote:
        "Notarisation happens in person before a Notary appointed under the Notaries Act, 1952, who verifies your identity and records the act in the notarial register. Every signatory must appear in person. We prepare the papers and confirm the place and time with you. No document is notarised online.",
    },
    "document-drafting": {
      photoAlt: "Hands signing a sale deed with a fountain pen, beside a rental agreement and a laptop",
      cardTag: "Deeds & Agreements",
      subLabel: "Draft preparation for deeds and agreements, including documents for NRIs",
      statutoryNote:
        "We prepare drafts based on the details you give us. Some documents must be executed on stamp paper, signed by hand and registered at the Sub-Registrar office. Electronic signatures are not valid for powers of attorney, wills, trusts or property sale and conveyance documents. For complex matters, please consult an advocate.",
    },
    affidavit: {
      photoAlt: "An affidavit on stamp paper with a seal impression, next to a passport and a pen",
      cardTag: "India & NRI Desk",
      subLabel: "Affidavit titles for India and NRIs, grouped by purpose",
      statutoryNote:
        "An affidavit is a sworn statement of facts. It does not by itself create legal rights and is not a substitute for a certificate or court order. The receiving authority decides the format it accepts. Making a false statement on oath is an offence.",
    },
    "meeseva-application": {
      photoAlt: "Paper folders in a clear desk tray in front of a screen showing an online form",
      cardTag: "Document checklist",
      subLabel: "Paperwork help for MeeSeva services across departments. Applications are filed through official MeeSeva channels.",
      statutoryNote:
        "We help you prepare documents for MeeSeva services. Applications are filed through official MeeSeva channels, and the department concerned decides the outcome. Government fees are paid at actuals. Requirements can change; the live MeeSeva screen is final.",
    },
    "legal-suggestion": {
      photoAlt: "A person in a blazer taking notes in a notebook during a phone consultation",
      cardTag: "Consultation request",
      subLabel: "Request a consultation with an independent advocate. Not legal advice.",
      statutoryNote:
        "This is a request to consult an independent advocate. It is not legal advice from Telangana e-Notary. Any advice is given by the advocate after they accept your request.",
    },
    "hire-an-advocate": {
      photoAlt: "A leather briefcase beside a navy case file tied with cotton tape and a pen",
      cardTag: "Independent advocate",
      subLabel: "Connect with an independent advocate. No ratings or rankings.",
      statutoryNote:
        "We pass your request to an independent advocate enrolled with a State Bar Council. The advocate decides whether to accept it and agrees fees directly with you. We do not rank or recommend advocates.",
    },
    "advocate-notice": {
      photoAlt: "A notice sheet beside a wax-sealed envelope, a fountain pen and a postal receipt",
      cardTag: "Issued by an advocate",
      subLabel: "Legal or public notice drafted and issued only by an advocate after their review",
      statutoryNote:
        "A legal or public notice is drafted, signed and issued only by an advocate after reviewing your facts and documents, and only after you approve the final text. Statutory time limits may apply; the advocate will confirm them.",
    },
    "pan-card": {
      photoAlt: "A hand sliding a sample PAN card into a navy card holder",
      cardTag: "New PAN & correction",
      subLabel: "Support and guidance for new PAN and PAN correction. Not affiliated with NSDL (Protean) or the Income Tax Department.",
      statutoryNote:
        "PAN is allotted by the Income Tax Department. Applications are processed by Protean eGov Technologies Ltd (formerly NSDL e-Governance). Telangana e-Notary is an independent private service that provides support and guidance only. It is not affiliated with NSDL, Protean or the Income Tax Department. We never ask for your OTP, Aadhaar number or PAN number. Government fees are paid at actuals. Requirements can change; the live NSDL (Protean) application site is final.",
    },
  },

  // docs/05 2.3: replaces the first sentence of the MeeSeva note when the operator is an
  // authorised MeeSeva centre (SITE.meesevaAuthorisedCentreId is set).
  meesevaAuthorisedSentence: "We are an authorised MeeSeva centre, ID {centreId}.",

  // docs/05 2.4
  bciGate: {
    heading: "Before you continue: Bar Council of India Rules",
    intro:
      "The Bar Council of India does not permit advocates to solicit work or advertise. By selecting \u201cI agree\u201d, you confirm that:",
    confirmations: [
      "you are seeking information about independent advocates on your own initiative, and no one has solicited or induced you through this website;",
      "the information here is general and is not legal advice, and using this website does not create an advocate\u2013client relationship;",
      "Telangana e-Notary is not a law firm and does not provide legal services. It only passes your request to an independent advocate, who decides whether to accept it and agrees fees directly with you.",
    ],
    agree: "I agree, continue",
    back: "Go back",
  },

  // docs/05 2.5. Reworded to "as far as I know": the spec wording contains a word the copy rules ban.
  eBondDeclaration:
    "I confirm that the information I have provided is true and correct as far as I know. I understand that stamp paper is sold at its government face value by a licensed stamp vendor, that it is a physical paper dispatched to me by India Speed Post or courier or collected in person or by my authorised representative, and that the correct stamp value depends on the document and the applicable law.",

  // docs/05 2.6
  feeNote:
    "Government charges (stamp value, MeeSeva or department fees, registration fees) are paid at actuals and are not our income. Our service charges are shown separately. Secure online payment via Razorpay link sent after consultation and scope confirmation. Soft copy shared online; hard copy dispatched via India Speed Post or courier (delivery charges extra).",

  proofsReminder:
    "Documents are verified and shared securely with our team after your callback \u2014 do not enter ID numbers or upload files in this enquiry form.",
  identityReminder: "Share it securely with our team after your call-back. Do not enter ID numbers in this form.",

  ui: {
    card: { pausedBadge: "Paused", cta: "Start request" },
    hero: { turnaroundLabel: "Typical turnaround", cta: "Request a call back" },
    fees: {
      heading: "Fees",
      caption: "Fee guidance for this service",
      columns: { item: "Item", paidTo: "Paid to", amount: "Amount" },
      payableTo: {
        government: "The government department",
        operator: "Telangana e-Notary",
        notary: "The Notary",
        advocate: "The advocate",
      },
      amount: {
        fixed: "{amount}",
        from: "From {amount}",
        range: "{min} to {max}",
        actuals: "At actuals",
        onRequest: "Shared when we call you back",
      },
    },
    proofs: { heading: "Documents we may need", usually: "Usually needed", ifApplicable: "If applicable" },
    faqHeading: "Frequently asked questions",
    paused: {
      title: "This service is paused",
      defaultMessage: "We are not taking new requests for this service right now. Please check back soon or contact us.",
    },
    meta: { titleTemplate: "{title} across Telangana" },
  },
} as const satisfies ServicesStaticDictionary;
