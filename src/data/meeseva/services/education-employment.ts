import type { MeeSevaService } from "../types";

/** Education, Employment & Scholarships. Source: Telangana MeeSeva services and document checklist PDF. */
export const EDUCATION_EMPLOYMENT_SERVICES: readonly MeeSevaService[] = [
  {
    id: "duplicate-memo-of-marks",
    title: "Duplicate Memo of Marks / Recounting / Migration Certificate",
    checklist: [
      { id: "edu-duplicate-memo-of-marks-hall-ticket-number", label: "Hall-ticket number", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "edu-duplicate-memo-of-marks-ssc-intermediate-or-board", label: "SSC/intermediate or board details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "edu-duplicate-memo-of-marks-original-memo-if-available", label: "Original memo if available", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
      { id: "edu-duplicate-memo-of-marks-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "edu-duplicate-memo-of-marks-fee-receipt", label: "Fee receipt", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "edu-duplicate-memo-of-marks-prescribed-application", label: "Prescribed application", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "age-certificate-education-certificates",
    title: "Age Certificate / Education certificates",
    checklist: [
      { id: "edu-age-certificate-education-certificates-school-records", label: "School records", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "edu-age-certificate-education-certificates-dob-proof", label: "DOB proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "edu-age-certificate-education-certificates-hall-ticket-admission-number", label: "Hall-ticket/admission number", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "edu-age-certificate-education-certificates-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "edu-age-certificate-education-certificates-institution-board-details", label: "Institution/board details", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "employment-exchange-registration-renewal",
    title: "Employment Exchange registration / renewal / modification",
    checklist: [
      { id: "edu-employment-exchange-registration-renewal-aadhaar-id", label: "Aadhaar/ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "edu-employment-exchange-registration-renewal-address-proof", label: "Address proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "edu-employment-exchange-registration-renewal-educational-certificates-and-marks", label: "Educational certificates and marks memos", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "edu-employment-exchange-registration-renewal-caste-certificate-if-applicable", label: "Caste certificate if applicable", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
      { id: "edu-employment-exchange-registration-renewal-photo", label: "Photo", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "edu-employment-exchange-registration-renewal-mobile-email", label: "Mobile/email", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "edu-employment-exchange-registration-renewal-existing-registration-number-for", label: "Existing registration number for renewal/modification", necessity: "usually", bringOriginal: true, identityDocument: false },
    ],
  },
  {
    id: "scholarship-epass",
    title: "Scholarship / ePASS",
    checklist: [
      { id: "edu-scholarship-epass-aadhaar", label: "Aadhaar", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "edu-scholarship-epass-student-bank-passbook", label: "Student bank passbook", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "edu-scholarship-epass-admission-bonafide", label: "Admission/bonafide", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "edu-scholarship-epass-previous-marks-memo", label: "Previous marks memo", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "edu-scholarship-epass-caste-and-income-certificates", label: "Caste and income certificates", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "edu-scholarship-epass-fee-receipt", label: "Fee receipt", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "edu-scholarship-epass-study-details", label: "Study details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "edu-scholarship-epass-photo", label: "Photo", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "edu-scholarship-epass-hostel-details-if-applicable", label: "Hostel details if applicable", necessity: "if_applicable", bringOriginal: false, identityDocument: false },
    ],
  },
];
