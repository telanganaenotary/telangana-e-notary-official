import { SITE, SITE_ADDRESS_LINES } from "@/data/site";
import type { LegalDocument } from "@/lib/i18n/types";

import { SERVICE_DELIVERY_VERSION } from "./versions";

// Service delivery policy (docs/05 7; this is Razorpay's "shipping" requirement, docs/05 8).
// Draft copy: a Telangana-enrolled advocate must review it before launch.

export const serviceDelivery = {
  version: SERVICE_DELIVERY_VERSION,
  title: "Service delivery policy",
  metaDescription:
    "How Telangana eNotary delivers its services: in-person collection at our Sirpur Kagaznagar office, drafts by email, and indicative timelines.",
  updatedOn: "2026-12-31",
  sections: [
    {
      id: "no-shipping",
      heading: "No physical shipping by default",
      paragraphs: [
        "We do not ship goods by default. Stamp paper and signed documents are collected in person, and drafts are sent by email.",
      ],
    },
    {
      id: "collection",
      heading: "Collecting from our office",
      paragraphs: [
        `Collect from ${SITE.legalName}, ${SITE_ADDRESS_LINES.join(", ")}. Our hours are ${SITE.hours.days}, ${SITE.hours.opens} to ${SITE.hours.closes} IST.`,
        "You can send an authorised representative. Ask us what they should carry, such as a written authorisation and their own identity document.",
        "We keep stamp paper for you for a limited period. We tell you how long when we confirm your request.",
      ],
    },
    {
      id: "stamp-paper",
      heading: "Stamp paper",
      paragraphs: [
        "Stamp paper is a physical item sold by a licensed vendor at its government face value. It is not issued, printed or delivered online. You or your authorised representative collect it at the office.",
      ],
    },
    {
      id: "drafts",
      heading: "Drafts and documents",
      paragraphs: [
        "We send drafts to the email address you give us. You check the draft, tell us what to change, and sign the final version by hand on paper. We do not offer electronic signatures.",
      ],
    },
    {
      id: "notarisation",
      heading: "Notarisation appointments",
      paragraphs: [
        "Notarisation happens in person before a Notary. We confirm your date and time by phone. Bring the documents and the identity proof we ask for.",
      ],
    },
    {
      id: "nri",
      heading: "If you live abroad",
      paragraphs: [
        "We send drafts by email and guide you on signing abroad. You arrange the courier of signed originals to India, unless we agree otherwise in writing.",
      ],
    },
    {
      id: "timelines",
      heading: "Timelines",
      paragraphs: [
        "Timelines on service pages are indicative. They depend on how complete your details are and on third parties such as notaries, advocates and government offices. We do not promise a fixed turnaround for any government process.",
      ],
    },
    {
      id: "contact",
      heading: "Questions",
      paragraphs: [`Write to ${SITE.email.support}.`],
    },
  ],
} as const satisfies LegalDocument;
