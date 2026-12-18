import type { MeeSevaService } from "../types";

/** Registration & Stamps. Source: Telangana MeeSeva services and document checklist PDF. */
export const REGISTRATION_STAMPS_SERVICES: readonly MeeSevaService[] = [
  {
    id: "encumbrance-certificate",
    title: "Encumbrance Certificate",
    checklist: [
      { id: "reg-encumbrance-certificate-sro", label: "SRO", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "reg-encumbrance-certificate-document-number-year-or", label: "Document number/year or property survey/door details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "reg-encumbrance-certificate-search-period", label: "Search period", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "reg-encumbrance-certificate-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "reg-encumbrance-certificate-fee", label: "Fee", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "certified-copy-of-registered",
    title: "Certified Copy of Registered Document",
    checklist: [
      { id: "reg-certified-copy-of-registered-document-number-year-sro", label: "Document number, year, SRO", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "reg-certified-copy-of-registered-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "reg-certified-copy-of-registered-fee", label: "Fee", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "reg-certified-copy-of-registered-proof-of-interest-if", label: "Proof of interest if required", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
    ],
  },
  {
    id: "firm-registration",
    title: "Firm Registration",
    checklist: [
      { id: "reg-firm-registration-proposed-firm-name", label: "Proposed firm name", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "reg-firm-registration-partnership-deed", label: "Partnership deed", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "reg-firm-registration-partners-aadhaar-pan-and", label: "Partners’ Aadhaar/PAN and photos", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "reg-firm-registration-address-proof", label: "Address proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "reg-firm-registration-business-address-proof-rent", label: "Business address proof/rent deed", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "reg-firm-registration-prescribed-forms-and-fee", label: "Prescribed forms and fee", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "firm-alteration-name-change",
    title: "Firm alteration / name change / constitution change",
    checklist: [
      { id: "reg-firm-alteration-name-change-existing-registration-certificate", label: "Existing registration certificate", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "reg-firm-alteration-name-change-amended-reconstituted-partnership-deed", label: "Amended/reconstituted partnership deed", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "reg-firm-alteration-name-change-partner-ids", label: "Partner IDs", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "reg-firm-alteration-name-change-consent-resolution", label: "Consent/resolution", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "reg-firm-alteration-name-change-prescribed-forms-and-fee", label: "Prescribed forms and fee", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "society-registration-amendments",
    title: "Society Registration / amendments",
    checklist: [
      { id: "reg-society-registration-amendments-memorandum-and-rules-by", label: "Memorandum and rules/by-laws", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "reg-society-registration-amendments-office-address-proof-noc", label: "Office address proof/NOC", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "reg-society-registration-amendments-member-ids-and-photographs", label: "Member IDs and photographs", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "reg-society-registration-amendments-governing-body-details", label: "Governing body details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "reg-society-registration-amendments-meeting-resolution", label: "Meeting resolution", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "reg-society-registration-amendments-affidavits-forms-and-fee", label: "Affidavits/forms and fee", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "hindu-marriage-certificate-special",
    title: "Hindu Marriage Certificate / Special Marriage services",
    checklist: [
      { id: "reg-hindu-marriage-certificate-special-age-proof-of-both", label: "Age proof of both parties", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "reg-hindu-marriage-certificate-special-address-residence-proof", label: "Address/residence proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "reg-hindu-marriage-certificate-special-photographs", label: "Photographs", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "reg-hindu-marriage-certificate-special-identity-documents", label: "Identity documents", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "reg-hindu-marriage-certificate-special-marriage-proof-invitation-or", label: "Marriage proof/invitation or priest/witness details where applicable", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
      { id: "reg-hindu-marriage-certificate-special-witness-ids", label: "Witness IDs", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "reg-hindu-marriage-certificate-special-prescribed-notice-declaration-forms", label: "Prescribed notice/declaration forms", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "pre-registration-slot-booking",
    title: "Pre-registration / slot booking (house, plot, flat, agriculture)",
    checklist: [
      { id: "reg-pre-registration-slot-booking-draft-deed", label: "Draft deed", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "reg-pre-registration-slot-booking-seller-and-buyer-ids", label: "Seller and buyer IDs/PAN", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "reg-pre-registration-slot-booking-title-link-documents", label: "Title/link documents", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "reg-pre-registration-slot-booking-ec", label: "EC", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "reg-pre-registration-slot-booking-property-tax-land-records", label: "Property tax/land records", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "reg-pre-registration-slot-booking-market-value-and-property", label: "Market value and property schedule", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "reg-pre-registration-slot-booking-photos-witness-details", label: "Photos/witness details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "reg-pre-registration-slot-booking-applicable-nocs-and-stamp", label: "Applicable NOCs and stamp/registration fee", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
];
