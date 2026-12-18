// MeeSeva department IDs and directory (docs/03 section 7). id === URL slug, permanently.
// The `police` split from source section 9 still needs owner confirmation (docs/03 section 7).

import type { MeeSevaDepartment } from "./types";
import { CIVIL_SUPPLIES_SERVICES } from "./services/civil-supplies";
import { EDUCATION_EMPLOYMENT_SERVICES } from "./services/education-employment";
import { ELECTION_SERVICES } from "./services/election";
import { LABOUR_INDUSTRIES_OTHER_SERVICES } from "./services/labour-industries-other";
import { MUNICIPAL_SERVICES } from "./services/municipal-administration";
import { POLICE_SERVICES } from "./services/police";
import { REGISTRATION_STAMPS_SERVICES } from "./services/registration-stamps";
import { REVENUE_SERVICES } from "./services/revenue";
import { UTILITIES_SERVICES } from "./services/utilities";

export const MEESEVA_DEPARTMENT_IDS = [
  "revenue",
  "civil-supplies",
  "municipal-administration",
  "registration-stamps",
  "election",
  "education-employment",
  "utilities",
  "police",
  "labour-industries-other",
] as const;
export type MeeSevaDepartmentId = (typeof MEESEVA_DEPARTMENT_IDS)[number];

export const MEESEVA_DEPARTMENTS: readonly MeeSevaDepartment[] = [
  {
    id: "revenue",
    title: "Revenue: Certificates & Land Records",
    slug: "revenue",
    intro: "Revenue services cover income, caste, residence and similar certificates, plus land records such as mutation, passbooks, pahani corrections, land conversion and encumbrance. Most applications need an ID, address proof and records that support the request. Use this list to gather papers before you visit a MeeSeva centre.",
    order: 1,
    services: REVENUE_SERVICES,
  },
  {
    id: "civil-supplies",
    title: "Civil Supplies: Ration Card & Gas",
    slug: "civil-supplies",
    intro: "Civil Supplies services cover new food security cards, corrections, adding or deleting members, transfers, change of household head, surrender and new gas connections. Family members' IDs and address proof are common requirements. Use this list to prepare originals before you visit a MeeSeva centre.",
    order: 2,
    services: CIVIL_SUPPLIES_SERVICES,
  },
  {
    id: "municipal-administration",
    title: "Municipal Administration (GHMC / CDMA)",
    slug: "municipal-administration",
    intro: "Municipal services cover birth and death certificates and their corrections, trade licences, building permission, water connections, property title transfer and assessment, and no-dues certificates. Hospital records, property tax receipts and ownership proof are common requirements. Prepare your papers with this list first.",
    order: 3,
    services: MUNICIPAL_SERVICES,
  },
  {
    id: "registration-stamps",
    title: "Registration & Stamps",
    slug: "registration-stamps",
    intro: "Registration and Stamps services include encumbrance certificates, certified copies of registered documents, firm and society registration, marriage certificates and slot booking for property registration. Document numbers, deeds and identity papers are common requirements. Use this list to prepare before you go.",
    order: 4,
    services: REGISTRATION_STAMPS_SERVICES,
  },
  {
    id: "election",
    title: "Election & Voter Services",
    slug: "election",
    intro: "Election services cover new voter enrolment, corrections, deletion and transposition requests, and voter ID status checks. A recent photograph, age proof and residence proof are common requirements. Use this list to prepare the papers you may need before you apply.",
    order: 5,
    services: ELECTION_SERVICES,
  },
  {
    id: "education-employment",
    title: "Education, Employment & Scholarships",
    slug: "education-employment",
    intro: "Education and employment services cover duplicate memos, recounting, migration certificates, age certificates, employment exchange registration and scholarship applications. Hall-ticket numbers, school records and caste or income certificates are common requirements. Use this list to gather your papers first.",
    order: 6,
    services: EDUCATION_EMPLOYMENT_SERVICES,
  },
  {
    id: "utilities",
    title: "Electricity & Water Utilities",
    slug: "utilities",
    intro: "Utility services cover new electricity connections, changes of name, load or category, water connection changes and disconnection requests. Ownership or occupancy proof, the latest bill and an ID are common requirements. Use this list to prepare before you apply.",
    order: 7,
    services: UTILITIES_SERVICES,
  },
  {
    id: "police",
    title: "Police Services",
    slug: "police",
    intro: "Police-related services include character and antecedent certificates, reports of missing or lost documents and permission for events. An ID, address proof and a letter stating the purpose are common requirements. Use this list to prepare the papers before you visit a MeeSeva centre.",
    order: 8,
    services: POLICE_SERVICES,
  },
  {
    id: "labour-industries-other",
    title: "Labour, Industries, Transport, Health & Other",
    slug: "labour-industries-other",
    intro: "This group covers shop and establishment registration, labour changes, industry incentives, mining permissions, driving licence and vehicle abstracts, Aarogyasri enrolment, disability services and temple bookings. Requirements vary widely by service. Use this list to prepare before you apply.",
    order: 9,
    services: LABOUR_INDUSTRIES_OTHER_SERVICES,
  },
];

export function getDepartment(id: MeeSevaDepartmentId): MeeSevaDepartment | undefined {
  return MEESEVA_DEPARTMENTS.find((d) => d.id === id);
}
