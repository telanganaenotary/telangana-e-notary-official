import type { NriDictionary } from "@/lib/i18n/types";

// NRI hub (docs/05 5; docs/06). The receiving authority in India has the final word on execution,
// attestation and stamping, and the copy says so. Callback windows are in IST (docs/03 5.1).

export const nri = {
  meta: {
    title: "NRI services: affidavits, power of attorney and deeds",
    description:
      "Remote help for NRIs in the USA, Canada, the UAE, the UK and elsewhere with affidavits, powers of attorney and deeds for use in Telangana.",
  },
  title: "Services for NRIs and overseas Indians",
  lead: "If you live abroad and need a document for use in Telangana, we help you choose the right title, prepare the draft and understand how to sign it where you are. We call or message you on WhatsApp at a time that suits your time zone, send a secure Razorpay payment link once the scope and price are confirmed, and share the soft copy by email or WhatsApp.",

  documents: {
    heading: "Documents NRIs often ask for",
    intro: "Common titles. The receiving office in India decides the exact wording and format.",
    items: [
      "NRI affidavits, such as status, address, marital status, no-objection and consent affidavits",
      "General and Special Power of Attorney, including for property",
      "Relinquishment and release deeds",
      "Gift, partition and family settlement deeds",
      "Property management, rental and development agreements",
      "Child travel consent and family maintenance agreements",
      "Bank operation mandates and estate settlement agreements",
    ],
    cta: { label: "Browse NRI document titles", href: "/documents/nri" },
  },

  execution: {
    heading: "Signing a document abroad",
    intro:
      "How you sign depends on the document and on who will receive it in India. Ask the receiving office what it accepts before you sign.",
    options: [
      {
        title: "Before an Indian consular officer",
        body: "Many Indian missions attest documents for use in India. Check the mission\u2019s website for appointment rules, identity proof, photographs, witnesses and fees.",
      },
      {
        title: "Before a foreign notary, with apostille or legalisation",
        body: "You can sign before a notary in the country where you live. Depending on that country and the document\u2019s use, an apostille or consular legalisation may be needed too.",
      },
      {
        title: "Signed on paper, by hand",
        body: "Powers of attorney, wills, trusts and property conveyance documents are signed by hand on paper. Electronic signatures are not valid for them.",
      },
    ],
  },

  stamping: {
    heading: "Stamping in India",
    paragraphs: [
      "A document signed abroad may need to be stamped in India, within the time limit in the applicable stamp law, after it first reaches India. We tell you what applies to your document.",
      "Whether the document must be on Indian stamp paper, on foreign notarial paper, or stamped after it arrives depends on the receiving authority. We help you ask the right question.",
    ],
  },

  courier: {
    heading: "Sending documents between India and abroad",
    paragraphs: [
      "Drafts and soft copies reach you by email or WhatsApp. Within India, we dispatch hard copies by India Speed Post or courier (delivery charges extra). Signed originals from abroad are sent to India by international courier, which you arrange unless we agree otherwise.",
      "Keep copies of the signed document, the notarial or consular certificate, any apostille, and the courier receipt. Make sure names, passport details, dates and property schedules match your records exactly.",
    ],
  },

  callback: {
    heading: "Call-back windows in IST",
    body: "Choose the window that suits your time zone. All times are Indian Standard Time. We call or message you on WhatsApp.",
    windows: [
      { value: "07-10", label: "07:00 to 10:00 IST" },
      { value: "10-13", label: "10:00 to 13:00 IST" },
      { value: "13-16", label: "13:00 to 16:00 IST" },
      { value: "16-19", label: "16:00 to 19:00 IST" },
      { value: "19-22", label: "19:00 to 22:00 IST" },
    ],
  },

  servicesHeading: "Services for NRIs",
  catalogue: {
    heading: "NRI-relevant document titles",
    intro: "Titles from our catalogue that NRIs often need. Request the one you want and we confirm the details on a WhatsApp call.",
  },
  cta: { label: "Start a request", href: "/services/document-drafting" },
  caution:
    "Requirements vary by country, mission and receiving authority in India. This page is general guidance, not legal advice. For property or inheritance matters, please consult an advocate.",
} as const satisfies NriDictionary;
