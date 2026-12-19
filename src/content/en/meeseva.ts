import { MEESEVA_REVIEWED_ON } from "@/data/meeseva/types";
import type { MeeSevaDictionary } from "@/lib/i18n/types";

// MeeSeva index, department pages and checklist labels (docs/03 7, docs/02 4.5).
// The static note is verbatim from docs/03 7 and appears on every MeeSeva page.

export const meeseva = {
  meta: {
    title: "MeeSeva document checklists",
    description:
      "Check which documents you need for Telangana MeeSeva services across 9 departments. Tick what you have, and our team calls you back to help with the rest.",
  },
  title: "MeeSeva document checklists",
  lead: "Find your service, check which documents you need, and tell us which ones you need help with. Our team calls you back and helps you prepare, wherever you are in Telangana. You do not upload anything here.",

  staticNote:
    "Requirements can change by service and district. The live MeeSeva application screen is final. We help you prepare; applications are filed through official MeeSeva channels and government fees are paid to the department.",

  reviewedLabel: "Checklist last reviewed {date}",
  reviewedOn: MEESEVA_REVIEWED_ON,

  index: {
    departmentsHeading: "Departments",
    openChecklist: "View checklists",
    serviceCountTemplate: "{count} services",
  },

  department: {
    metaTitleTemplate: "{department}: MeeSeva checklist",
    metaDescriptionTemplate:
      "Documents needed for {department} services on MeeSeva in Telangana. Check what you have and what you need help with.",
    servicesHeading: "Services",
    breadcrumbLabel: "MeeSeva checklists",
  },

  checklist: {
    heading: "Documents you need",
    have: "I have it",
    needHelp: "Need help",
    usually: "Usually required",
    ifApplicable: "If it applies to you",
    bringOriginal: "Original may be needed for verification",
    progress: "{answered} of {total} documents answered",
    continueCta: "Continue to request",
    incompleteHint: "Answer every document so we know where you need help.",
    identityReminder: "Share it securely with our team after your call-back. Do not enter ID numbers in this form.",
  },
} as const satisfies MeeSevaDictionary;
