import { common } from "@/content/en/common";
import { SITE } from "@/data/site";
import { STAMP_VENDOR } from "@/data/stamp-vendor";
import type { AboutDictionary, LabelledValue } from "@/lib/i18n/types";

// About page (docs/05 7; Razorpay KYC: the description must match the business type). Business
// positioning amendment (docs/11 header note): a remote-assisted documentation and service-support
// platform. The legal business name appears only on /legal/* and the street address only on /contact
// and /legal/*, so this page names the brand and points to those pages for seller details.
// "Facts you can check" moved here from the home page. GSTIN is shown only when registered (SITE.gstin).

const gstin: readonly LabelledValue[] = SITE.gstin ? [{ label: "GSTIN", value: SITE.gstin }] : [];

export const about = {
  meta: {
    title: "About us",
    description:
      "Telangana e-Notary is a remote-assisted legal documentation and service-support platform for working professionals across Telangana and NRIs abroad.",
  },
  title: "About Telangana e-Notary",
  lead: "Telangana e-Notary is a remote-assisted legal documentation and service-support platform. We work with busy professionals in Hyderabad and every district of Telangana, and with NRIs in the USA, Canada, the UAE, the UK and elsewhere, who cannot visit offices, stamp vendors, notaries or advocates in person.",
  sections: [
    {
      heading: "What we do",
      paragraphs: [
        "We help people get the papers they need: non-judicial stamp paper from a licensed stamp vendor, drafts of deeds, agreements and affidavits, MeeSeva document checklists, and appointments for in-person notarisation. We also pass requests to independent advocates.",
      ],
    },
    {
      heading: "How we work",
      paragraphs: [
        "You send an enquiry on this website. Our team or a legal professional calls you back, by phone in India or by WhatsApp call or message if you live abroad, to confirm what you need, the supporting documents and the price.",
        "Secure online payment via Razorpay link sent after consultation and scope confirmation. You share the required documents securely with our team, and our team and legal professionals handle the work.",
        "Soft copy shared online; hard copy dispatched via India Speed Post or courier (delivery charges extra).",
      ],
    },
    {
      heading: "Licensed stamp vendor",
      paragraphs: [
        `Stamp paper is supplied through a licensed stamp vendor, ${STAMP_VENDOR.holder}. The licence details are on the Legality page. Stamp paper is sold at its government face value, and any service charge is shown separately.`,
      ],
    },
    {
      heading: "Independent of the government",
      paragraphs: [
        "We are an independent private business. This is not a website of the Government of India, the Government of Telangana, the Registration & Stamps Department, MeeSeva or any court, and we do not use government emblems or logos.",
        "Government applications are filed through official channels, and government fees are paid to the department concerned.",
      ],
    },
    {
      heading: "What we do not do",
      paragraphs: [
        "We do not notarise online. Notarial acts happen in person before a Notary appointed under the Notaries Act, 1952.",
        "We do not issue, print or generate stamp paper online. Stamp paper is a physical paper from a licensed stamp vendor.",
        "We are not a law firm and we do not give legal advice. Advice and representation come from independent advocates, who agree their fees directly with you.",
      ],
    },
  ],
  facts: {
    heading: "Facts you can check",
    intro: "These are details of our business that you can verify.",
    items: [
      { label: "Trading name", value: SITE.brand },
      {
        label: "Stamp vendor licence",
        value: "Licensed stamp vendor. The licence details are on the Legality page.",
      },
      { label: "Who we serve", value: "People across Telangana, including Hyderabad and every district, and NRIs abroad" },
      { label: "Support hours", value: common.footer.hoursValue },
      { label: "Email", value: SITE.email.support },
      { label: "Charges", value: "Government charges are shown separately from our service charges" },
      { label: "Payment", value: "Secure Razorpay payment link, sent only after we confirm the scope and price with you" },
      { label: "Delivery", value: "Soft copy by email or WhatsApp; hard copy by India Speed Post or courier (delivery charges extra)" },
      { label: "Seller details", value: "Our legal name and proprietor are in the Terms of use and Privacy Notice. Our office address is on the Contact page." },
      ...gstin,
    ],
  },
  cta: { label: "Contact us", href: "/contact" },
} as const satisfies AboutDictionary;
