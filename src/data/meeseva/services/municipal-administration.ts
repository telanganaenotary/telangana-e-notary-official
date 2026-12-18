import type { MeeSevaService } from "../types";

/** Municipal Administration (GHMC / CDMA). Source: Telangana MeeSeva services and document checklist PDF. */
export const MUNICIPAL_SERVICES: readonly MeeSevaService[] = [
  {
    id: "birth-certificate",
    title: "Birth Certificate",
    checklist: [
      { id: "mun-birth-certificate-hospital-birth-report-or", label: "Hospital birth report or birth registration details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "mun-birth-certificate-parents-ids", label: "Parents’ IDs", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "mun-birth-certificate-child-parent-details", label: "Child/parent details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "mun-birth-certificate-address-proof", label: "Address proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-birth-certificate-discharge-summary-where-available", label: "Discharge summary where available", necessity: "if_applicable", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "birth-certificate-correction-child",
    title: "Birth certificate correction / child name inclusion",
    checklist: [
      { id: "mun-birth-certificate-correction-child-existing-birth-certificate-registration", label: "Existing birth certificate/registration number", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-birth-certificate-correction-child-parents-ids", label: "Parents’ IDs", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "mun-birth-certificate-correction-child-proof-of-correct-spelling", label: "Proof of correct spelling/date (hospital/school records)", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-birth-certificate-correction-child-affidavit-or-supporting-declaration", label: "Affidavit or supporting declaration if required", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
      { id: "mun-birth-certificate-correction-child-prescribed-late-name-inclusion", label: "Prescribed late-name inclusion documents", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "death-certificate",
    title: "Death Certificate",
    checklist: [
      { id: "mun-death-certificate-hospital-death-report-medical", label: "Hospital death report/medical certificate", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-death-certificate-deceased-details", label: "Deceased details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "mun-death-certificate-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "mun-death-certificate-burial-cremation-details-if", label: "Burial/cremation details if asked", necessity: "if_applicable", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "death-certificate-correction-non",
    title: "Death certificate correction / non-availability certificate",
    checklist: [
      { id: "mun-death-certificate-correction-non-existing-record-or-search", label: "Existing record or search particulars", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "mun-death-certificate-correction-non-hospital-death-proof", label: "Hospital/death proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-death-certificate-correction-non-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "mun-death-certificate-correction-non-affidavit-supporting-evidence", label: "Affidavit/supporting evidence", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-death-certificate-correction-non-local-authority-search-details", label: "Local authority search details", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "trade-licence-renewal",
    title: "Trade Licence / renewal",
    checklist: [
      { id: "mun-trade-licence-renewal-aadhaar-pan-of-applicant", label: "Aadhaar/PAN of applicant", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "mun-trade-licence-renewal-business-address-proof", label: "Business address proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-trade-licence-renewal-ownership-proof-or-rent", label: "Ownership proof or rent/lease deed", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-trade-licence-renewal-property-tax-receipt", label: "Property tax receipt", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-trade-licence-renewal-business-activity-details", label: "Business activity details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "mun-trade-licence-renewal-photo", label: "Photo", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-trade-licence-renewal-noc-fire-health-permissions", label: "NOC/fire/health permissions where applicable", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
    ],
  },
  {
    id: "building-permission",
    title: "Building Permission",
    checklist: [
      { id: "mun-building-permission-title-deed-link-documents", label: "Title deed/link documents", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-building-permission-ec", label: "EC", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-building-permission-property-tax-receipt", label: "Property tax receipt", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-building-permission-site-plan-building-plan", label: "Site plan/building plan by licensed technical person", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-building-permission-land-use-zoning-details", label: "Land-use/zoning details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "mun-building-permission-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "mun-building-permission-required-nocs", label: "Required NOCs", necessity: "usually", bringOriginal: true, identityDocument: false },
    ],
  },
  {
    id: "water-connection",
    title: "Water connection",
    checklist: [
      { id: "mun-water-connection-ownership-rent-proof", label: "Ownership/rent proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-water-connection-property-tax-assessment-number", label: "Property tax/assessment number", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "mun-water-connection-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "mun-water-connection-plumbing-site-details", label: "Plumbing/site details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "mun-water-connection-prior-dues-clearance-if", label: "Prior dues clearance if required", necessity: "if_applicable", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "transfer-of-title-deeds",
    title: "Transfer of Title Deeds / New Assessment / Sub-division",
    checklist: [
      { id: "mun-transfer-of-title-deeds-registered-deed", label: "Registered deed", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-transfer-of-title-deeds-previous-assessment-property-tax", label: "Previous assessment/property tax details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "mun-transfer-of-title-deeds-ec", label: "EC", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-transfer-of-title-deeds-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "mun-transfer-of-title-deeds-property-schedule-and-survey", label: "Property schedule and survey/door number", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "mun-transfer-of-title-deeds-sanctioned-plan-where-applicable", label: "Sanctioned plan where applicable", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
    ],
  },
  {
    id: "ghmc-no-dues-vacancy",
    title: "GHMC No Dues / Vacancy Remission",
    checklist: [
      { id: "mun-ghmc-no-dues-vacancy-assessment-ptin", label: "Assessment/PTIN", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "mun-ghmc-no-dues-vacancy-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "mun-ghmc-no-dues-vacancy-tax-receipts", label: "Tax receipts", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "mun-ghmc-no-dues-vacancy-vacancy-evidence-inspection-details", label: "Vacancy evidence/inspection details or supporting proof as applicable", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
    ],
  },
];
