import { common } from "@/content/en/common";
import { orPending, SITE, SITE_ADDRESS_LINES } from "@/data/site";
import type { AboutDictionary, LabelledValue } from "@/lib/i18n/types";

// About page (docs/05 7 seller identity; Razorpay KYC: the description must match the business type).
// GSTIN is shown only when the business is registered (SITE.gstin).

const gstin: readonly LabelledValue[] = SITE.gstin ? [{ label: "GSTIN", value: SITE.gstin }] : [];

export const about = {
  meta: {
    title: "About us",
    description:
      "Telangana eNotary is a brand of Shree Krishna Non Judicial Stamp, a licensed stamp vendor and independent document-assistance business in Sirpur Kagaznagar.",
  },
  title: "About Telangana eNotary",
  lead: "Telangana eNotary is a brand of Shree Krishna Non Judicial Stamp, a private business in Sirpur Kagaznagar, Komaram Bheem Asifabad district, Telangana.",
  sections: [
    {
      heading: "What we do",
      paragraphs: [
        "We help people prepare the papers they need: non-judicial stamp paper from a licensed stamp vendor, drafts of deeds, agreements and affidavits, MeeSeva document checklists, and appointments for in-person notarisation. We also pass requests to independent advocates.",
        "We call you back to confirm the details and the fees before any payment.",
      ],
    },
    {
      heading: "Licensed stamp vendor",
      paragraphs: [
        `${SITE.legalName} is a licensed non-judicial stamp vendor. Licence No. ${orPending(SITE.stampVendorLicenceNo)}. Stamp paper is sold at its government face value, and any service charge is shown separately.`,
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
        "We are not a law firm and we do not give legal advice. Advice and representation come from independent advocates, who agree their fees directly with you.",
      ],
    },
  ],
  facts: {
    heading: "Business details",
    items: [
      { label: "Trading name", value: SITE.brand },
      { label: "Legal name", value: SITE.legalName },
      { label: "Proprietor", value: SITE.proprietor },
      { label: "Office", value: SITE_ADDRESS_LINES.join(", ") },
      { label: "Hours", value: common.footer.hoursValue },
      { label: "Email", value: SITE.email.support },
      { label: "Stamp vendor licence", value: orPending(SITE.stampVendorLicenceNo) },
      ...gstin,
    ],
  },
  cta: { label: "Contact us", href: "/contact" },
} as const satisfies AboutDictionary;
