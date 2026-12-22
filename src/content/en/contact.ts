import type { ContactDictionary } from "@/lib/i18n/types";

// Contact page (docs/05 7 and 8). No personal phone number and no WhatsApp click-to-chat link, ever (tech.md A6).
// The address, hours and email addresses are read from SITE by the view. The phone number is shown
// only when BUSINESS_PHONE_E164 is declared in src/data/site.ts; until then `unavailableNote` is shown.

export const contact = {
  meta: {
    title: "Contact us",
    description:
      "Contact Telangana e-Notary: request a call back, or write to our support, privacy and grievance email addresses. Remote help across Telangana and for NRIs.",
  },
  title: "Contact us",
  lead: "Send a request and we call you back: a phone call in India, or a WhatsApp call or message if you live abroad. You can also write to us.",
  office: {
    heading: "Office",
    addressLabel: "Address",
    hoursLabel: "Support hours",
    hoursValue: "Monday to Saturday, 10:00 AM to 9:00 PM IST",
    pinLabel: "PIN code",
  },
  emails: {
    heading: "Email",
    items: [
      { label: "Support", kind: "support", description: "Questions about a request or a service" },
      { label: "Privacy", kind: "privacy", description: "Access, correction or erasure of your personal data" },
      { label: "Grievance", kind: "grievance", description: "Complaints (we acknowledge within 48 hours)" },
    ],
  },
  phone: {
    heading: "Phone",
    configuredNote: "Call us during support hours.",
    unavailableNote:
      "Our business phone number will be shown here once it is set up. Until then, send a request and we will call you back.",
  },
  callback: {
    heading: "Request a call back",
    paragraphs: [
      "The quickest way to reach us is a service request. Choose a service, fill in the short form, and we call you back at a time that suits you. If you live abroad, tell us your time zone and we call or message you on WhatsApp within the window you choose.",
    ],
  },
  cta: { label: "Start a request", href: "/services" },
} as const satisfies ContactDictionary;
