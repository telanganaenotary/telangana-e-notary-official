import { SITE_ADDRESS_LINES } from "@/data/site";
import { STAMP_VENDOR } from "@/data/stamp-vendor";
import type { LegalityDictionary } from "@/lib/i18n/types";

// Legality page (/legality): a plain-language summary of the laws behind each service and how the
// business follows them. Statutory copy, so it lives in code and never in Sanity (product.md).
// It must never suggest that notarisation happens online (docs/05 5). The banned-word list in
// tech.md 6 applies (BCI Rule 36): no superlatives and no government-affiliation phrases.
// Counsel review: this page is part of the advocate sign-off in docs/05 (Day 10) like /legal/*.

export const legality = {
  meta: {
    title: "Legality",
    description:
      "The laws behind Telangana e-Notary: Notaries Act, Indian Stamp Act, Registration Act, IT Act, Advocates Act and DPDP Act, and how each of our services follows them.",
  },
  title: "Legality",
  subtitle: "The law behind Telangana e-Notary",
  lead: "Every service on this website works within Indian law. This page lists the laws that apply to our services, what each law requires, and how we follow it. \u201ce-Notary\u201d is our brand name. Notarisation itself always happens in person before a Notary appointed under the Notaries Act, 1952.",
  tocLabel: "On this page",

  modes: {
    id: "online-and-in-person",
    heading: "What happens online and what happens in person",
    intro:
      "We use the internet to save you trips: to understand your need, prepare drafts and keep you updated. Steps that the law requires to be done on paper or in person stay on paper and in person.",
    online: {
      title: "Online, with our team",
      items: [
        "Sending us an enquiry on this website",
        "A call back by phone, or a WhatsApp call or message if you live abroad",
        "Receiving drafts and soft copies by email or WhatsApp for you to check",
        "Paying our service charge through a Razorpay payment link, sent only after we agree the scope and price with you",
      ],
    },
    inPerson: {
      title: "In person, on paper",
      items: [
        "Non-judicial stamp paper, sold by a licensed stamp vendor at its government face value",
        "Signing your document by hand",
        "Notarisation before a Notary appointed under the Notaries Act, 1952",
        "Swearing an affidavit before a Notary or an Oath Commissioner",
        "Registration of a document at the Sub-Registrar office, where the law requires it",
        "Government applications, which are filed through official MeeSeva or PAN service channels",
      ],
    },
  },

  laws: {
    id: "laws",
    heading: "The laws we work under",
    intro: "Each card names a law, says in plain words what it requires, and explains how our service follows it.",
    appliesToLabel: "Applies to",
    saysLabel: "What the law says",
    weFollowLabel: "How we follow it",
    items: [
      {
        id: "stamp-vendor",
        title: "Stamp and Vendor",
        appliesTo: "Generate estamp paper / bond paper, deeds and agreements",
        says: [
          "Stamp paper under the Indian Stamp Act, 1899 may be sold only by a stamp vendor who holds a licence, and only within the scope of that licence.",
        ],
        weFollow: [
          `Licensed Stamp Vendor: ${STAMP_VENDOR.holder}`,
          `Stamp Vendor Licence No.: ${STAMP_VENDOR.licenceNo}, issued by ${STAMP_VENDOR.issuedBy}, dated ${STAMP_VENDOR.issuedOn}, valid from ${STAMP_VENDOR.validFrom} to ${STAMP_VENDOR.validTo}`,
          `Scope: authorised to vend ${STAMP_VENDOR.scope}`,
          `Authorised vending address: ${SITE_ADDRESS_LINES.join(", ")}`,
        ],
      },
      {
        id: "notaries-act",
        title: "Notaries Act, 1952 and Notaries Rules, 1956",
        appliesTo: "Notarise Now, affidavits, NRI documents",
        says: [
          "Only a Notary appointed by the Central Government or a State Government can perform notarial acts, such as verifying, authenticating or attesting the signing of a document and administering an oath (section 8).",
          "The Notary records each notarial act in the register kept under the Notaries Rules, 1956.",
          "The Act has no procedure for notarising a document over video or online.",
        ],
        weFollow: [
          "\u201cNotarise Now\u201d books an in-person appointment. The Notary checks your identity and your original ID, and you sign in front of the Notary.",
          "We never create seals, stamps, signatures or \u201cnotarised\u201d labels on this website.",
          "We show a Notary\u2019s name and registration details only with that Notary\u2019s written consent.",
        ],
      },
      {
        id: "stamp-act",
        title: "Indian Stamp Act, 1899, as applicable in Telangana",
        appliesTo: "Generate estamp paper / bond paper, deeds and agreements",
        says: [
          "Many documents must carry stamp duty. The amount depends on the type of document and the stamp schedule that applies in Telangana.",
          "A document that is not properly stamped cannot be used as evidence until the duty and any penalty are paid (section 35).",
          "Non-judicial stamp paper is sold by stamp vendors licensed under the State\u2019s stamp rules.",
        ],
        weFollow: [
          "Stamp paper comes from a licensed non-judicial stamp vendor at its government face value. We never add a mark-up to the stamp value.",
          "The stamp value is shown on its own line, separate from any service charge.",
          "We do not generate, print or download stamp paper online. \u201cGenerate estamp paper / bond paper\u201d is a request for physical stamp paper.",
          "If you are not sure of the stamp value, choose \u201cHelp me decide\u201d and a person will help you. The website never calculates stamp duty.",
          "Refunds for spoiled or unused stamps follow Chapter V of the Act, through the Collector and within its time limits.",
        ],
      },
      {
        id: "registration-act",
        title: "Registration Act, 1908",
        appliesTo: "Generate Document (deeds and long leases)",
        says: [
          "Some documents must be registered at the Sub-Registrar office, for example a sale deed or gift deed of immovable property, or a lease for more than one year (section 17).",
          "The people who sign the document appear before the Sub-Registrar to admit that they signed it.",
        ],
        weFollow: [
          "We prepare the draft and tell you when registration is likely to be needed.",
          "You, or a representative you authorise in the way the law allows, attend the Sub-Registrar office. We do not register documents ourselves.",
          "Stamp duty and registration fees are paid to the government at actuals and are not our income.",
        ],
      },
      {
        id: "it-act",
        title: "Information Technology Act, 2000",
        appliesTo: "Drafts and soft copies we share with you",
        says: [
          "Electronic records and electronic signatures are legally recognised (sections 4 and 5), and a record can be authenticated with a digital or electronic signature (sections 3 and 3A).",
          "These rules do not apply to some documents (section 1(4) and the First Schedule): negotiable instruments other than cheques, powers of attorney, trusts, wills, and contracts for the sale or conveyance of immovable property.",
        ],
        weFollow: [
          "We use email and WhatsApp only to share drafts, soft copies and updates with you.",
          "Powers of attorney, wills, trusts and property sale documents are always signed by hand on paper. We do not offer electronic signing of any document.",
        ],
      },
      {
        id: "sakshya-adhiniyam",
        title: "Bharatiya Sakshya Adhiniyam, 2023",
        appliesTo: "Soft copies and electronic records",
        says: [
          "This law replaced the Indian Evidence Act, 1872 from 1 July 2024. Electronic records can be admitted as evidence, subject to the conditions and certificate in sections 61 to 63.",
        ],
        weFollow: [
          "The soft copy we send is for your reference. The signed paper original, stamped, notarised or registered as needed, is the document you rely on. Keep it safe.",
        ],
      },
      {
        id: "oaths-affidavits",
        title: "Oaths Act, 1969 and Bharatiya Nyaya Sanhita, 2023",
        appliesTo: "Affidavit",
        says: [
          "An affidavit is a statement of facts that you swear or affirm before a person authorised to administer oaths, such as a Notary or an Oath Commissioner.",
          "Making a false statement on oath is an offence under the Bharatiya Nyaya Sanhita, 2023.",
        ],
        weFollow: [
          "We prepare the affidavit draft from the facts you give us. You read it and confirm that it is true before you sign.",
          "You swear the affidavit in person before the Notary or Oath Commissioner.",
          "The authority that receives your affidavit decides the format it accepts. An affidavit does not replace a certificate or a court order.",
        ],
      },
      {
        id: "advocates-act",
        title: "Advocates Act, 1961 and Bar Council of India Rules (Rule 36)",
        appliesTo: "Legal Suggestion, Hire an Advocate, General Notice by Advocate",
        says: [
          "Only advocates enrolled with a State Bar Council can practise law and give legal advice or representation.",
          "Rule 36 of the Bar Council of India Rules does not allow advocates to solicit work or advertise, directly or indirectly.",
        ],
        weFollow: [
          "Telangana e-Notary is not a law firm and does not give legal advice. We only pass your request to an independent advocate.",
          "Advocate pages open only after you read and accept the Bar Council of India acknowledgement.",
          "We do not rank, rate or recommend advocates, and we show no testimonials or success rates.",
          "The advocate decides whether to accept your request and agrees fees directly with you. A legal notice is drafted, signed and issued only by the advocate.",
        ],
      },
      {
        id: "government-applications",
        title: "MeeSeva and PAN applications",
        appliesTo: "MeeSeva Application, NSDL PAN Card",
        says: [
          "MeeSeva services are delivered by the Government of Telangana, and the department concerned decides each application.",
          "PAN is allotted by the Income Tax Department. Applications for a new PAN or a correction go through the authorised PAN service providers, Protean (formerly NSDL e-Gov) and UTIITSL.",
        ],
        weFollow: [
          "We help you prepare documents and check them against the department\u2019s list. Applications are filed only through official channels.",
          "Government fees are paid at actuals and shown separately from our service charge.",
          "We are not affiliated with MeeSeva, Protean (NSDL), UTIITSL or the Income Tax Department.",
          "This website never asks for your Aadhaar number, PAN or an OTP.",
        ],
      },
      {
        id: "dpdp-act",
        title: "Digital Personal Data Protection Act, 2023 and DPDP Rules, 2025",
        appliesTo: "Every form on this website",
        says: [
          "A business must tell you what personal data it collects and why, take your clear consent, keep the data safe, let you correct or erase it, and handle your complaints.",
        ],
        weFollow: [
          "A short notice appears above every form, and the consent box is never ticked for you.",
          "We ask only for the details needed to respond. There are no file uploads and no ID number fields on this website.",
          "Our Privacy Notice names every service provider that handles your data.",
          "You can ask us to correct or erase your data at any time through the Grievance page.",
        ],
      },
      {
        id: "consumer-protection",
        title: "Consumer Protection Act, 2019 and E-Commerce Rules, 2020",
        appliesTo: "Prices, payments and complaints",
        says: [
          "A seller must show who it is, give a clear price breakdown and refund terms, avoid misleading practices, and name a grievance officer who acknowledges complaints within 48 hours and resolves them within one month.",
        ],
        weFollow: [
          "Government charges, our service charge and any advocate or notary fee are shown as separate lines.",
          "Our Terms of use, Refund and cancellation policy and Grievance page set out these rights.",
          "No pre-ticked boxes, no countdown timers and no hidden charges.",
        ],
      },
      {
        id: "emblems",
        title: "Emblems and Names (Prevention of Improper Use) Act, 1950 and State Emblem of India (Prohibition of Improper Use) Act, 2005",
        appliesTo: "This whole website",
        says: [
          "These laws stop private businesses from using the State Emblem of India, or names and symbols that suggest government approval, without permission.",
        ],
        weFollow: [
          "We use no government emblem, seal or logo. Telangana e-Notary is an independent private business and not a website of the Government of India, the Government of Telangana, MeeSeva or any court.",
        ],
      },
    ],
  },

  remote: {
    id: "remote-notarisation",
    heading: "What about online or remote notarisation?",
    paragraphs: [
      "The Notaries Act, 1952 and its rules were written for notarial acts done in the physical presence of the Notary. They have no procedure for notarising a document over video or online.",
      "You may read that the IT Act, 2000 and a few court orders support online notarisation. Those court orders accepted electronically signed and notarised affidavits on the facts of particular cases. They do not create a general rule, and a bank, Sub-Registrar, embassy or government office may still refuse such a document.",
      "Until the law clearly provides for it, we offer notarisation only in person before an appointed Notary. If you live abroad, our NRI services page explains how to sign before an Indian consular officer, or before a local notary with an apostille where required.",
    ],
  },

  related: {
    id: "related",
    heading: "Read more",
    links: [
      { label: "Disclaimer", href: "/legal/disclaimer" },
      { label: "Terms of use", href: "/legal/terms" },
      { label: "Privacy notice", href: "/legal/privacy" },
      { label: "Refund and cancellation", href: "/legal/refund-policy" },
      { label: "Grievance redressal", href: "/legal/grievance" },
      { label: "NRI services", href: "/nri-services" },
    ],
  },

  caution:
    "This page is a general summary of the laws that apply to our services. It is not legal advice. Laws, stamp schedules and fees change, and the text of the law and the decision of the authority concerned are final. For advice on your own matter, please consult an advocate.",
  cta: { label: "Browse services", href: "/services" },
  secondaryCta: { label: "Contact us", href: "/contact" },
} as const satisfies LegalityDictionary;
