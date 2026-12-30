import { SITE, SITE_ADDRESS_LINES } from "@/data/site";
import type { LegalDocument } from "@/lib/i18n/types";

import { PRIVACY_POLICY_VERSION } from "./versions";

// Privacy Notice (docs/05 6.8; inventory 6.1, erasure 6.4, retention 6.5, breach 6.7).
// Revision 2: the website has no database. Enquiry details exist only in the admin mailbox, the
// optional archive mailbox and the owner's WhatsApp alert chat. Sanity holds public website
// content only and is deliberately not mentioned as a processor.
// Draft copy: a Telangana-enrolled advocate must review it before launch.

const address = `${SITE.legalName}, ${SITE_ADDRESS_LINES.join(", ")}`;

export const privacy = {
  version: PRIVACY_POLICY_VERSION,
  title: "Privacy Notice",
  metaDescription:
    "How Telangana e-Notary uses the details you send in a request: what we collect, who processes it, how long we keep it, and your rights under the DPDP Act, 2023.",
  updatedOn: "2026-12-30",
  sections: [
    {
      id: "who-we-are",
      heading: "Who we are",
      paragraphs: [
        `The Data Fiduciary for this website is ${SITE.legalName} (proprietor ${SITE.proprietor}), trading as ${SITE.brand}. Our address is ${address}.`,
        `For anything about your personal data, write to ${SITE.email.support}.`,
      ],
    },
    {
      id: "data-we-collect",
      heading: "The data we collect",
      paragraphs: [
        "We collect only what we need to respond to your request. The table shows each kind of data, why we collect it, where it ends up and who processes it for us.",
      ],
      table: {
        caption: "Personal data we collect, why, where it goes and who handles it",
        head: ["Data", "Why we collect it", "Where it ends up", "Service providers"],
        rows: [
          [
            "Name, phone number, email (optional), preferred contact method and language",
            "To respond to your request and call you back",
            "Our admin mailbox, an archive mailbox and the owner\u2019s WhatsApp alert chat",
            "Resend, Meta WhatsApp, Vercel (in transit)",
          ],
          [
            "District or country of residence, time zone",
            "To route your request and choose a call-back time",
            "Admin and archive mailboxes",
            "Resend",
          ],
          [
            "Relation, relative\u2019s name, gender and address of the applicant (stamp paper, notarisation, document drafting, affidavit, MeeSeva and PAN requests)",
            "To prepare the papers in the applicant\u2019s name and complete the stamp vendor\u2019s sale register fields",
            "Admin and archive mailboxes",
            "Resend",
          ],
          [
            "Organisation and representative details (stamp paper requests for an organisation)",
            "Same as above",
            "Admin and archive mailboxes",
            "Resend",
          ],
          [
            "Name, relation, relative\u2019s name, age and residential address of each party (document drafting and advocate notice requests). No Aadhaar or other ID numbers",
            "To prepare the draft with the correct party details",
            "Admin and archive mailboxes",
            "Resend",
          ],
          [
            "Food Security Card (ration card) number, only if you give it (MeeSeva requests)",
            "To prepare your MeeSeva application paperwork",
            "Admin and archive mailboxes",
            "Resend",
          ],
          [
            "Facts you describe about a matter",
            "To prepare your document or brief an independent advocate",
            "Admin and archive mailboxes",
            "Resend",
          ],
          [
            "Copies of documents you choose to share with our team after the call-back",
            "To verify details and prepare your document or application",
            "Our business email or business WhatsApp chat, never this website",
            "Meta WhatsApp, our email provider",
          ],
          [
            "Name, email and mobile number for a payment link (only if you go ahead)",
            "To send you a secure Razorpay payment link",
            "Razorpay\u2019s systems, under its own privacy terms",
            "Razorpay",
          ],
          [
            "Name, delivery address and mobile number (only for hard-copy delivery)",
            "To dispatch your documents",
            "The shipping record of India Post or the courier",
            "India Post or the courier we use",
          ],
          [
            "Consent record: time, notice version, a fingerprint of the notice text, and your choices",
            "To show that you consented (DPDP Act, section 6)",
            "Inside each alert email in the admin and archive mailboxes",
            "Resend",
          ],
          [
            "Acknowledgement message",
            "To confirm we received your request",
            "Your own inbox or WhatsApp",
            "Resend, Meta WhatsApp",
          ],
          [
            "IP address",
            "To block bots and limit abuse",
            "Not stored by us. It is sent to Cloudflare Turnstile, and a one-way hash is kept for up to 24 hours",
            "Cloudflare, Upstash",
          ],
          [
            "Usage statistics: pages viewed, device type, approximate location",
            "To understand how the website is used",
            "Google Analytics first-party cookies (_ga), used only to measure overall traffic and page performance, with no form details",
            "Google",
          ],
        ],
      },
    },
    {
      id: "not-collected",
      heading: "What we do not collect",
      paragraphs: ["Please do not enter any of the following in a website form. Our forms block or screen them."],
      bullets: [
        "Aadhaar, PAN, passport, voter ID or bank account numbers.",
        "Scans or photos of identity documents. This website has no file uploads. If your work needs copies of documents, we tell you on the call-back which ones and how to share them securely with our team. Where an Aadhaar copy is needed, please share a masked Aadhaar.",
        "Health information.",
        "Information about anyone under 18. This service is for adults.",
      ],
    },
    {
      id: "purposes",
      heading: "Why we use your data",
      paragraphs: [
        "We use your details only to respond to your request. That means calling you back, preparing and delivering your documents, booking a notary appointment, helping with stamp paper, helping you prepare MeeSeva papers, sending a payment link once you agree the scope and price, or passing your request to an independent advocate you have asked to hear from. We also keep the records that the law requires.",
        "We do not sell your data and we do not use it for advertising.",
      ],
    },
    {
      id: "legal-basis",
      heading: "Our basis for using your data",
      paragraphs: [
        "We rely on your consent, which you give by ticking the consent box before you submit a form. Where the DPDP Act allows, we also use data for the legitimate uses listed in section 7, such as complying with a law.",
        "WhatsApp updates are separate and optional. We send them only if you tick that box.",
      ],
    },
    {
      id: "service-providers",
      heading: "Service providers and processing outside India",
      paragraphs: [
        "We share your details only with the service providers below, and only for the purpose shown. Some of them process data outside India.",
      ],
      table: {
        caption: "Service providers that process data for us",
        head: ["Provider", "What it does for us"],
        rows: [
          ["Resend", "Sends our alert emails and any email acknowledgement to you"],
          ["Meta WhatsApp", "Delivers the alert to the owner, and your acknowledgement if you opted in"],
          ["Cloudflare (Turnstile)", "Spam and bot protection on forms"],
          ["Upstash", "Abuse prevention: short-lived hashes only, not your details"],
          ["Vercel", "Hosts this website"],
          ["Google Analytics", "Overall traffic and page performance statistics only, never your form details"],
          ["Razorpay", "Payment links and payments, only if you go ahead after the call-back"],
          ["India Post or a courier", "Delivery of hard copies, only if you choose hard-copy delivery"],
        ],
      },
    },
    {
      id: "analytics",
      heading: "Analytics",
      paragraphs: [
        "We use Google Analytics to measure overall site traffic and page performance. It sets first-party Google Analytics cookies (_ga) on this website for that purpose only. It receives page views and general events only. It never receives anything you type into a form. We keep the data for 2 months.",
        "Advertising storage, ad personalisation, Google Signals and cross-site ad tracking are switched off. We do not use analytics data for advertising.",
        "You can block or clear analytics cookies at any time in your browser settings. The website works the same without them.",
      ],
    },
    {
      id: "retention",
      heading: "How long we keep your data",
      paragraphs: [
        "We do not keep your details in a website database. They sit in the mailboxes and chats described above, and the owner clears them on a fixed schedule. The same schedule applies to document copies you share with our team.",
      ],
      table: {
        caption: "Retention periods",
        head: ["Where", "How long"],
        rows: [
          ["Requests that did not lead to work", "Deleted 6 months after we close the request"],
          ["Requests that led to completed work", "Deleted 24 months after completion"],
          ["Archive mailbox copy", "Deleted after 24 months"],
          ["Owner\u2019s WhatsApp alert chat", "Messages disappear after 90 days"],
          ["Abuse-prevention hashes (Upstash)", "Up to 24 hours"],
          ["Website analytics (Google Analytics)", "2 months"],
        ],
      },
    },
    {
      id: "your-rights",
      heading: "Your rights",
      paragraphs: ["Under sections 11 to 14 of the Digital Personal Data Protection Act, 2023, you can:"],
      bullets: [
        "ask for a summary of the personal data we hold about you and how we use it;",
        "ask us to correct, complete or update your data;",
        "ask us to erase your data, unless a law requires us to keep it;",
        "use our grievance process if you are unhappy with how we handled your data; and",
        "nominate another person to exercise your rights if you die or become unable to do so.",
      ],
    },
    {
      id: "erasure",
      heading: "How to ask for erasure or correction",
      paragraphs: [
        `Write to ${SITE.email.support} or use the Grievance page. We confirm who you are by calling the phone number you gave in your request, and we acknowledge your request within 48 hours.`,
        "After we have confirmed your identity, we delete your request from the admin and archive mailboxes and from the WhatsApp alert chat, and we tell you when it is done, within 7 days.",
      ],
    },
    {
      id: "withdraw-consent",
      heading: "Withdrawing consent",
      paragraphs: [
        `You can withdraw consent at any time as easily as you gave it: write to ${SITE.email.support}, use the Grievance page, or reply STOP to a WhatsApp message to end WhatsApp updates. Withdrawing consent does not affect what we did before you withdrew it.`,
      ],
    },
    {
      id: "children",
      heading: "Children",
      paragraphs: [
        "This service is for people aged 18 or over, and every form asks you to confirm your age. We do not knowingly collect data about children. If you believe we hold such data, write to us and we will delete it.",
      ],
    },
    {
      id: "security",
      heading: "How we protect your data",
      paragraphs: [
        "The website uses HTTPS. Secrets are held only in server settings. Access to the mailboxes is limited to the owner, with two-step verification on every account we use. Logs and analytics carry no personal details. Our forms block Aadhaar-like and PAN-like numbers.",
      ],
    },
    {
      id: "breach",
      heading: "If something goes wrong",
      paragraphs: [
        "If a personal data breach affects you, we will tell the Data Protection Board of India without delay, and send it a detailed report within 72 hours. We will also tell you without delay what happened, the likely impact, what we have done, what you can do, and how to reach us.",
      ],
    },
    {
      id: "grievance",
      heading: "Questions and complaints",
      paragraphs: [
        `Write to ${SITE.email.support} or use the Grievance page. We acknowledge complaints within 48 hours and aim to resolve them within one month.`,
      ],
    },
    {
      id: "dpbi",
      heading: "Complaint to the Data Protection Board of India",
      paragraphs: [
        "If we do not resolve your complaint, you can complain to the Data Protection Board of India. We ask you to use our grievance process first.",
      ],
    },
    {
      id: "version",
      heading: "Version and changes",
      paragraphs: [
        `This notice is version ${PRIVACY_POLICY_VERSION}, effective Wednesday, 30 December 2026. When we change it, we change the version, and the version you consented to is recorded with your request.`,
      ],
    },
  ],
} as const satisfies LegalDocument;
