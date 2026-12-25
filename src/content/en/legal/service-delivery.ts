import { SITE, SITE_ADDRESS_LINES } from "@/data/site";
import type { LegalDocument } from "@/lib/i18n/types";

import { SERVICE_DELIVERY_VERSION } from "./versions";

// Service delivery policy (docs/05 7; this is Razorpay's "shipping" requirement, docs/05 8).
// Business positioning amendment (docs/11 header note): soft copy by email or WhatsApp, and hard copy
// by India Speed Post or courier, billed separately. Pre-launch text change: the version stays at the
// launch date because no customer has seen or accepted an earlier text.
// Draft copy: a Telangana-enrolled advocate must review it before launch.

export const serviceDelivery = {
  version: SERVICE_DELIVERY_VERSION,
  title: "Service delivery policy",
  metaDescription:
    "How Telangana e-Notary delivers its services: soft copies by email or WhatsApp, hard copies by India Speed Post or courier, and indicative timelines.",
  updatedOn: "2026-12-26",
  sections: [
    {
      id: "how-we-deliver",
      heading: "How we deliver",
      paragraphs: [
        "We work remotely with people across Telangana and with NRIs abroad. After your call-back, we confirm the scope, the price and how you want to receive your documents. Delivery starts after the work is complete and any payment is received.",
      ],
      bullets: [
        "Soft copy: drafts and final documents are sent to the email address or WhatsApp number you gave us.",
        "Hard copy: physical documents, including stamp paper and signed or notarised documents, are dispatched to your address in India by India Speed Post or courier.",
      ],
    },
    {
      id: "delivery-charges",
      heading: "Delivery charges",
      paragraphs: [
        "India Speed Post and courier charges are billed separately, in addition to our service charges. We tell you the delivery charge before you pay, and state it separately from our service charge.",
        "Government charges, such as stamp paper face value, are never marked up and are shown separately from both our service charges and delivery charges.",
      ],
    },
    {
      id: "dispatch-and-tracking",
      heading: "Dispatch and tracking",
      paragraphs: [
        "We dispatch to the address you confirm on the call. When a hard copy is dispatched, we share the India Speed Post or courier tracking number by email or WhatsApp.",
        "Please check that the address, PIN code and recipient name are correct. If a parcel is returned because of an incorrect address or because nobody received it, re-dispatch is charged again.",
      ],
    },
    {
      id: "stamp-paper",
      heading: "Stamp paper",
      paragraphs: [
        "Stamp paper is a physical paper sold by a licensed vendor at its government face value, in the purchaser\u2019s name. It is not issued, printed or downloaded online. We dispatch it by India Speed Post or courier.",
        `If you prefer, you or your authorised representative can collect it from ${SITE.legalName}, ${SITE_ADDRESS_LINES.join(", ")}, during our hours (${SITE.hours.days}, ${SITE.hours.opens} to ${SITE.hours.closes} IST). Ask us what a representative should carry, such as a written authorisation and their own identity document.`,
      ],
    },
    {
      id: "drafts",
      heading: "Drafts and documents",
      paragraphs: [
        "We send drafts as a soft copy. You check the draft, tell us what to change, and sign the final version by hand on paper. We do not offer electronic signatures.",
      ],
    },
    {
      id: "notarisation",
      heading: "Notarisation",
      paragraphs: [
        "Notarisation happens in person before a Notary appointed under the Notaries Act, 1952. Every signatory must appear before the Notary. We confirm the place, date and time on the call, and the notarised document can then be delivered by India Speed Post or courier.",
      ],
    },
    {
      id: "nri",
      heading: "If you live abroad",
      paragraphs: [
        "We send drafts and soft copies by email or WhatsApp and guide you on signing abroad. We dispatch hard copies to an address in India. You arrange the international courier of signed originals to India, unless we agree otherwise in writing.",
      ],
    },
    {
      id: "timelines",
      heading: "Timelines",
      paragraphs: [
        "Timelines on service pages are indicative. They depend on how complete your details are, on third parties such as notaries, advocates and government offices, and on India Speed Post or courier transit times, which vary by location. We do not promise a fixed turnaround for any government process or delivery.",
      ],
    },
    {
      id: "contact",
      heading: "Questions",
      paragraphs: [`Write to ${SITE.email.support}.`],
    },
  ],
} as const satisfies LegalDocument;
