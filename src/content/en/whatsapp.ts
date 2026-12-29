import type { WhatsAppDictionary } from "@/lib/i18n/types";

// Automated WhatsApp replies on the Cloud API line, and the admin digest email (docs/04 A8.5).
// Copy rules (tech.md A6, docs/05): no superlatives, no government-affiliation claims, no fees or
// stamp values, and notarisation is always in person before a Notary. The sender is an automated
// line: every reply points to a person (support line, email, contact page).
//
// Placeholders, filled at send time: {site} canonical origin, {phoneLine} the support line sentence
// (or the contact-page sentence when no public number is configured), {email}, {office}, {hours},
// {docType}. Meta limits for the list menu: header 60, body 1,024, footer 60, button 20,
// row title 24, row description 72 characters (tests/unit/whatsapp-auto-responder.test.ts).

export const whatsapp = {
  menu: {
    header: "Telangana e-Notary",
    body: "This is the automated WhatsApp line of Telangana e-Notary, an independent private service. Your message has been forwarded to our team. Choose a topic below for quick information.",
    footer: "Automated replies only",
    button: "View options",
    sectionTitle: "Topics",
    rows: {
      services: { title: "Our services", description: "Stamp paper, drafting, affidavits, notarisation booking and more" },
      meeseva: { title: "MeeSeva checklists", description: "Documents to keep ready for MeeSeva services" },
      process: { title: "How it works & office", description: "Steps, in-person notarisation and where we are" },
      support: { title: "Contact our team", description: "Reach a person by phone or email" },
    },
  },

  replies: {
    services:
      "Telangana e-Notary is an independent private service. We help with:\n" +
      "\u2022 Non-judicial stamp paper from a licensed stamp vendor\n" +
      "\u2022 Booking in-person notarisation\n" +
      "\u2022 Drafts of deeds, agreements and affidavits, including for NRIs\n" +
      "\u2022 MeeSeva paperwork help\n" +
      "\u2022 Consultations with independent advocates and advocate notices\n" +
      "\u2022 NSDL PAN card support\n\n" +
      "Notarisation always happens in person before a Notary appointed under the Notaries Act, 1952. No document is notarised online.\n\n" +
      "Details: {site}/services",
    meeseva:
      "Our MeeSeva checklists show the documents to keep ready for each service, department by department:\n{site}/meeseva-checklist\n\n" +
      "Requirements can change by service and district, and the live MeeSeva application screen is final. We help you prepare; applications are filed through official MeeSeva channels.",
    process:
      "How it works:\n" +
      "1. Send an enquiry at {site}/services, or contact us.\n" +
      "2. We review your need and your documents, and prepare drafts where needed.\n" +
      "3. Notarisation happens in person before a Notary. We confirm the place and time with you.\n\n" +
      "Office: {office}\nHours: {hours}\n{phoneLine}",
    support:
      "This WhatsApp number sends automated replies only. To talk to a person:\n{phoneLine}Email: {email}\nContact page: {site}/contact",
    fees:
      "Charges depend on the document and the service. Stamp duty is a government charge, paid at face value and shown separately from our service charge. " +
      "For an exact quote, see the service details at {site}/services or contact our team.\n{phoneLine}",
    inPersonOnly:
      "Indian law requires notarisation in person: you sign before a Notary appointed under the Notaries Act, 1952, who checks your original ID. We do not notarise online, by video or by e-sign. " +
      "We help with drafting, document checklists and booking your in-person appointment.\n{phoneLine}",
    meesevaKeyword:
      "You can check the documents needed for each MeeSeva service here:\n{site}/meeseva-checklist\n\nOur team has received your message and will review it.",
    documentType:
      "Thank you. We have noted that your message is about {docType}. Our team has received it and will get back to you during support hours ({hours}).\n{phoneLine}",
    location:
      "Office: {office}\nHours: {hours}\n\nNotarisation happens in person before a Notary; we confirm the place and time with you. Full contact details: {site}/contact\n{phoneLine}",
    media:
      "Please do not send ID cards or other personal documents to this automated number. Files sent here are not opened or forwarded. Share them only when our team asks, on our support line.\n{phoneLine}",
    capNotice:
      "We have received many messages today, so your latest messages could not be forwarded automatically. Please contact our team directly.\n{phoneLine}Email: {email}",
  },

  documentTypes: {
    affidavit: "an affidavit",
    poa: "a power of attorney",
    agreement: "an agreement",
    attestation: "attestation",
    deed: "a deed",
    notarisation: "notarisation",
  },

  supportPhoneLine: "Call or WhatsApp our support line: {phone}\n",
  noPhoneLine: "Our phone number is on the contact page: {site}/contact\n",

  digest: {
    subjectTemplate: "[WhatsApp] {count} message(s) from {sender}",
    fallbackSender: "WhatsApp User",
    intro: "Messages received on the automated WhatsApp line, oldest first.",
    nameLabel: "Name",
    nameMissing: "Not shared",
    phoneLabel: "Phone",
    phoneHidden: "Hidden by the customer (WhatsApp username). Our automated reply gave them the support contact details.",
    messagesHeading: "Messages",
    droppedTemplate: "{count} more message(s) from this sender were left out to keep this email short.",
    replyReminder: "Reply from the business phone or support email. Never reply from the automated WhatsApp API line.",
    mediaNote: "Media files are never downloaded or attached.",
    nonAffiliation: "Independent private service. Not a Government of Telangana website.",
  },
} as const satisfies WhatsAppDictionary;
