import type { MeeSevaService } from "../types";

/** Civil Supplies: Ration Card & Gas. Source: Telangana MeeSeva services and document checklist PDF. */
export const CIVIL_SUPPLIES_SERVICES: readonly MeeSevaService[] = [
  {
    id: "new-food-security-card",
    title: "New Food Security Card / New Ration Card",
    checklist: [
      { id: "civ-new-food-security-card-aadhaar-of-all-family", label: "Aadhaar of all family members", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "civ-new-food-security-card-family-head-mobile-number", label: "Family head mobile number", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "civ-new-food-security-card-address-residence-proof", label: "Address/residence proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "civ-new-food-security-card-family-photograph-if-asked", label: "Family photograph if asked", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
      { id: "civ-new-food-security-card-income-family-details", label: "Income/family details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "civ-new-food-security-card-surrender-deletion-proof-from", label: "Surrender/deletion proof from previous card or state if applicable", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
    ],
  },
  {
    id: "ration-card-corrections-missing",
    title: "Ration Card corrections / missing details",
    checklist: [
      { id: "civ-ration-card-corrections-missing-existing-fsc-ration-card", label: "Existing FSC/ration card number", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "civ-ration-card-corrections-missing-aadhaar-of-cardholder-and", label: "Aadhaar of cardholder and affected member", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "civ-ration-card-corrections-missing-proof-supporting-each-correction", label: "Proof supporting each correction (DOB, name, gender, relationship, address)", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "civ-ration-card-corrections-missing-relevant-birth-school-marriage", label: "Relevant birth/school/marriage documents", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "addition-of-family-member",
    title: "Addition of family member",
    checklist: [
      { id: "civ-addition-of-family-member-existing-fsc", label: "Existing FSC", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "civ-addition-of-family-member-aadhaar-of-member", label: "Aadhaar of member", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "civ-addition-of-family-member-birth-certificate-for-child", label: "Birth certificate for child or marriage proof for spouse", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "civ-addition-of-family-member-relationship-proof", label: "Relationship proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "civ-addition-of-family-member-address-and-mobile-details", label: "Address and mobile details", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "deletion-of-member",
    title: "Deletion of member",
    checklist: [
      { id: "civ-deletion-of-member-existing-fsc", label: "Existing FSC", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "civ-deletion-of-member-aadhaar", label: "Aadhaar", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "civ-deletion-of-member-death-certificate-or-migration", label: "Death certificate or migration/marriage/duplicate-card reason proof", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "civ-deletion-of-member-declaration", label: "Declaration", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "transfer-migration-of-ration",
    title: "Transfer / migration of ration card",
    checklist: [
      { id: "civ-transfer-migration-of-ration-existing-card", label: "Existing card", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "civ-transfer-migration-of-ration-aadhaar-of-family-members", label: "Aadhaar of family members", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "civ-transfer-migration-of-ration-new-address-proof", label: "New address proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "civ-transfer-migration-of-ration-migration-transfer-details", label: "Migration/transfer details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "civ-transfer-migration-of-ration-surrender-or-transfer-particulars", label: "Surrender or transfer particulars as portal asks", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "change-of-household-head",
    title: "Change of household head",
    checklist: [
      { id: "civ-change-of-household-head-existing-fsc", label: "Existing FSC", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "civ-change-of-household-head-aadhaar-of-current-and", label: "Aadhaar of current and proposed head", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "civ-change-of-household-head-death-certificate-consent-relationship", label: "Death certificate/consent/relationship proof as applicable", necessity: "if_applicable", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "surrender-of-ration-card",
    title: "Surrender of ration card",
    checklist: [
      { id: "civ-surrender-of-ration-card-original-card-fsc-details", label: "Original card/FSC details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "civ-surrender-of-ration-card-aadhaar-id-of-cardholder", label: "Aadhaar/ID of cardholder", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "civ-surrender-of-ration-card-reason-and-declaration", label: "Reason and declaration", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "new-gas-connection",
    title: "New Gas Connection",
    checklist: [
      { id: "civ-new-gas-connection-aadhaar-id", label: "Aadhaar/ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "civ-new-gas-connection-address-proof", label: "Address proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "civ-new-gas-connection-bank-details", label: "Bank details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "civ-new-gas-connection-mobile-number", label: "Mobile number", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "civ-new-gas-connection-ration-card-or-other", label: "Ration card or other KYC documents required by the chosen LPG distributor", necessity: "usually", bringOriginal: true, identityDocument: false },
    ],
  },
];
