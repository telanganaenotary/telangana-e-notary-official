import { orPending, SITE, SITE_ADDRESS_LINES } from "@/data/site";
import type { LegalDocument } from "@/lib/i18n/types";

import { GRIEVANCE_VERSION } from "./versions";

// Grievance redressal (docs/05 7: Consumer Protection (E-Commerce) Rules 2020, DPDP Act).
// The officer's details come from SITE. TODO(T1.10): the owner supplies the name and designation.
// Draft copy: a Telangana-enrolled advocate must review it before launch.

const officer = SITE.grievanceOfficer;

export const grievance = {
  version: GRIEVANCE_VERSION,
  title: "Grievance redressal",
  metaDescription:
    "How to complain to Telangana e-Notary: the Grievance Officer\u2019s contact details, our 48-hour acknowledgement, and our one-month resolution time.",
  updatedOn: "2026-12-31",
  sections: [
    {
      id: "officer",
      heading: "Grievance Officer",
      paragraphs: [
        `Name: ${orPending(officer?.name)}`,
        `Designation: ${orPending(officer?.designation)}`,
        `Email: ${SITE.email.grievance}`,
        `Address: ${SITE.legalName}, ${SITE_ADDRESS_LINES.join(", ")}`,
      ],
    },
    {
      id: "how-to-complain",
      heading: "How to complain",
      paragraphs: [
        `Email ${SITE.email.grievance} or write to the address above. Please include your name, a phone number, your reference number (it starts with TEN-) if you have one, and what went wrong.`,
        `For a request about your personal data, such as access, correction or erasure, you can also write to ${SITE.email.privacy}.`,
      ],
    },
    {
      id: "our-commitment",
      heading: "What we commit to",
      paragraphs: [
        "We acknowledge every complaint within 48 hours.",
        "We resolve it within one month of receiving it, and we tell you the outcome and the reason.",
      ],
    },
    {
      id: "escalation",
      heading: "If you are not satisfied",
      paragraphs: [
        "You can approach a Consumer Commission under the Consumer Protection Act, 2019.",
        "For a complaint about your personal data, you can complain to the Data Protection Board of India. We ask you to use this grievance process first.",
      ],
    },
    {
      id: "advocates-and-authorities",
      heading: "Complaints about advocates, notaries or authorities",
      paragraphs: [
        "Advocates and notaries are independent. A complaint about their professional conduct goes to their regulator, such as the State Bar Council. A complaint about a government decision goes to the department concerned. We will help you find the right place to write.",
      ],
    },
  ],
} as const satisfies LegalDocument;
