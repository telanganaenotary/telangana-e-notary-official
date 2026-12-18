import type { MeeSevaService } from "../types";

/** Election & Voter Services. Source: Telangana MeeSeva services and document checklist PDF. */
export const ELECTION_SERVICES: readonly MeeSevaService[] = [
  {
    id: "new-voter-enrolment",
    title: "New voter enrolment (Form 6)",
    checklist: [
      { id: "ele-new-voter-enrolment-recent-photograph", label: "Recent photograph", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "ele-new-voter-enrolment-age-proof", label: "Age proof (birth certificate, school certificate, passport/PAN or accepted proof)", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "ele-new-voter-enrolment-ordinary-residence-proof", label: "Ordinary residence proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "ele-new-voter-enrolment-aadhaar-optional-as-per", label: "Aadhaar optional as per current rules", necessity: "if_applicable", bringOriginal: true, identityDocument: true },
    ],
  },
  {
    id: "correction-deletion-transposition",
    title: "Correction / deletion / transposition (Forms 8 / relevant form)",
    checklist: [
      { id: "ele-correction-deletion-transposition-epic-voter-id-number", label: "EPIC/Voter ID number", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "ele-correction-deletion-transposition-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "ele-correction-deletion-transposition-proof-supporting-correction-or", label: "Proof supporting correction or new address", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "ele-correction-deletion-transposition-death-migration-evidence-for", label: "Death/migration evidence for deletion where applicable", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
    ],
  },
  {
    id: "voter-id-certificate-status",
    title: "Voter ID certificate / status services",
    checklist: [
      { id: "ele-voter-id-certificate-status-epic-number-or-registered", label: "EPIC number or registered mobile details", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "ele-voter-id-certificate-status-applicant-identity-details", label: "Applicant identity details", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "ele-voter-id-certificate-status-supporting-documents-if-correction", label: "Supporting documents if correction is requested", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
];
