import type { MeeSevaService } from "../types";

/** Electricity & Water Utilities. Source: Telangana MeeSeva services and document checklist PDF. */
export const UTILITIES_SERVICES: readonly MeeSevaService[] = [
  {
    id: "new-electricity-connection",
    title: "New electricity connection",
    checklist: [
      { id: "uti-new-electricity-connection-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "uti-new-electricity-connection-ownership-rent-occupancy-proof", label: "Ownership/rent/occupancy proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "uti-new-electricity-connection-address-and-premises-details", label: "Address and premises details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "uti-new-electricity-connection-wiring-installation-details", label: "Wiring/installation details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "uti-new-electricity-connection-load-requirement", label: "Load requirement", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "uti-new-electricity-connection-landlord-noc-where-applicable", label: "Landlord NOC where applicable", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
    ],
  },
  {
    id: "name-change-load-change",
    title: "Name change / load change / category change",
    checklist: [
      { id: "uti-name-change-load-change-latest-bill-service-connection", label: "Latest bill/service connection number", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "uti-name-change-load-change-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "uti-name-change-load-change-ownership-occupancy-proof", label: "Ownership/occupancy proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "uti-name-change-load-change-sale-deed-rent-deed", label: "Sale deed/rent deed or legal-heir proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "uti-name-change-load-change-load-details", label: "Load details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "uti-name-change-load-change-noc-undertaking-if-required", label: "NOC/undertaking if required", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
    ],
  },
  {
    id: "water-connection-enhancement-name",
    title: "Water connection / enhancement / name change",
    checklist: [
      { id: "uti-water-connection-enhancement-name-property-ownership-occupancy-proof", label: "Property ownership/occupancy proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "uti-water-connection-enhancement-name-property-tax-assessment", label: "Property tax/assessment", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "uti-water-connection-enhancement-name-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "uti-water-connection-enhancement-name-existing-connection-number-for", label: "Existing connection number for change/enhancement", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "uti-water-connection-enhancement-name-plumbing-site-details", label: "Plumbing/site details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "uti-water-connection-enhancement-name-dues-clearance", label: "Dues clearance", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "disconnection-request",
    title: "Disconnection request",
    checklist: [
      { id: "uti-disconnection-request-consumer-service-number", label: "Consumer/service number", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "uti-disconnection-request-latest-bill", label: "Latest bill", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "uti-disconnection-request-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "uti-disconnection-request-reason-and-required-undertaking", label: "Reason and required undertaking", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "uti-disconnection-request-no-dues-payment-details", label: "No-dues/payment details", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
];
