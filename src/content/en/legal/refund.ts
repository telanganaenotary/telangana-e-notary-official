import { SITE } from "@/data/site";
import type { LegalDocument } from "@/lib/i18n/types";

import { REFUND_POLICY_VERSION } from "./versions";

// Refund and cancellation policy (docs/05 4 and 7; Razorpay KYC readiness, docs/05 8).
// Draft copy: a Telangana-enrolled advocate must review it before launch.

export const refund = {
  version: REFUND_POLICY_VERSION,
  title: "Refund and cancellation policy",
  metaDescription:
    "When service charges are refundable at Telangana e-Notary, how government charges and stamp paper are handled, and how long refunds take.",
  updatedOn: "2026-12-26",
  sections: [
    {
      id: "scope",
      heading: "What this policy covers",
      paragraphs: [
        `This policy covers charges paid to ${SITE.legalName} for its own documentation and coordination services. Government charges, advocate fees and notary fees follow the rules below.`,
        "Payments are made online through a secure Razorpay payment link that we send to your email and mobile number after we confirm the scope and price with you. There is no payment step on this website. India Speed Post or courier charges, if any, are billed separately.",
      ],
    },
    {
      id: "service-charges",
      heading: "Our service charges",
      paragraphs: ["How a refund works depends on how far the work has gone."],
      table: {
        caption: "Refunds of our service charges, by stage of work",
        head: ["Stage", "Refund"],
        rows: [
          ["Before we start work", "Refunded in full"],
          ["After drafting has started, before delivery", "Refunded pro rata for the work not yet done"],
          ["After delivery, notarisation or filing", "Not refundable"],
        ],
      },
    },
    {
      id: "government-charges",
      heading: "Government charges and stamp paper",
      paragraphs: [
        "Government charges are paid at actuals and are not our income. We do not refund them ourselves.",
        "Stamp paper is sold at its government face value. If a stamp paper is spoiled or left unused, the Indian Stamp Act, 1899 (Chapter V) allows an allowance or refund through the Collector, subject to its conditions and time limits. We can explain the process, but the Collector decides, and we do not refund face value ourselves.",
        "MeeSeva and other department fees are refundable only under the department\u2019s own procedure.",
      ],
    },
    {
      id: "advocate-and-notary-fees",
      heading: "Advocate and notary fees",
      paragraphs: [
        "Advocates and notaries are independent. Their fees are agreed and paid directly to them, and any refund follows their own terms.",
      ],
    },
    {
      id: "cancelling",
      heading: "How to cancel or ask for a refund",
      paragraphs: [
        `Tell us as early as you can. Write to ${SITE.email.support} with your reference number (it starts with TEN-), or tell us when we call you. We will say what stage the work is at and what refund applies.`,
      ],
    },
    {
      id: "timing",
      heading: "How long a refund takes",
      paragraphs: [
        "Once we approve a refund, we pay it to the original payment method within 7 working days.",
      ],
    },
    {
      id: "disagreement",
      heading: "If you disagree",
      paragraphs: [
        "Use the Grievance page. We acknowledge complaints within 48 hours and aim to resolve them within one month.",
      ],
    },
  ],
} as const satisfies LegalDocument;
