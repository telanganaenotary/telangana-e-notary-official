import type { MeeSevaService } from "../types";

/** Labour, Industries, Transport, Health & Other. Source: Telangana MeeSeva services and document checklist PDF. */
export const LABOUR_INDUSTRIES_OTHER_SERVICES: readonly MeeSevaService[] = [
  {
    id: "shop-and-establishment-registration",
    title: "Shop & Establishment registration / renewal",
    checklist: [
      { id: "lab-shop-and-establishment-registration-owner-manager-id", label: "Owner/manager ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "lab-shop-and-establishment-registration-business-address-proof", label: "Business address proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "lab-shop-and-establishment-registration-rent-lease-deed-or", label: "Rent/lease deed or ownership proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "lab-shop-and-establishment-registration-employee-details", label: "Employee details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "lab-shop-and-establishment-registration-business-commencement-details", label: "Business commencement details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "lab-shop-and-establishment-registration-prescribed-form-and-fee", label: "Prescribed form and fee", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "labour-notice-of-change",
    title: "Labour notice of change / duplicate certificate",
    checklist: [
      { id: "lab-labour-notice-of-change-existing-registration-number-certificate", label: "Existing registration number/certificate", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "lab-labour-notice-of-change-revised-particulars", label: "Revised particulars", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "lab-labour-notice-of-change-owner-manager-id", label: "Owner/manager ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "lab-labour-notice-of-change-supporting-proof-for-change", label: "Supporting proof for change", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "lab-labour-notice-of-change-prescribed-form", label: "Prescribed form", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "industry-incentives-subsidy",
    title: "Industry incentives / subsidy",
    checklist: [
      { id: "lab-industry-incentives-subsidy-udyam-industry-registration", label: "Udyam/industry registration", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "lab-industry-incentives-subsidy-pan-gst", label: "PAN/GST", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "lab-industry-incentives-subsidy-project-report", label: "Project report", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "lab-industry-incentives-subsidy-investment-invoices", label: "Investment invoices", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "lab-industry-incentives-subsidy-bank-details", label: "Bank details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "lab-industry-incentives-subsidy-land-building-proof", label: "Land/building proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "lab-industry-incentives-subsidy-statutory-licences", label: "Statutory licences", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "lab-industry-incentives-subsidy-production-employment-details-as", label: "Production/employment details as scheme requires", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "mining-mineral-dealer-quarry",
    title: "Mining / mineral dealer / quarry permissions",
    checklist: [
      { id: "lab-mining-mineral-dealer-quarry-applicant-company-id-and", label: "Applicant/company ID and registration", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "lab-mining-mineral-dealer-quarry-land-lease-title-details", label: "Land/lease/title details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "lab-mining-mineral-dealer-quarry-survey-map", label: "Survey map", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "lab-mining-mineral-dealer-quarry-mineral-and-quantity-particulars", label: "Mineral and quantity particulars", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "lab-mining-mineral-dealer-quarry-technical-environmental-forest-permissions", label: "Technical/environmental/forest permissions as applicable", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
      { id: "lab-mining-mineral-dealer-quarry-solvency-and-fee", label: "Solvency and fee", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "driving-licence-learner-licence",
    title: "Driving licence / learner licence / DL abstract / RC abstract",
    checklist: [
      { id: "lab-driving-licence-learner-licence-aadhaar-id", label: "Aadhaar/ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "lab-driving-licence-learner-licence-age-and-address-proof", label: "Age and address proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "lab-driving-licence-learner-licence-learner-licence-or-vehicle", label: "Learner/licence or vehicle registration details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "lab-driving-licence-learner-licence-medical-certificate-where-required", label: "Medical certificate where required", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
      { id: "lab-driving-licence-learner-licence-photo-signature", label: "Photo/signature", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "lab-driving-licence-learner-licence-fee-and-slot-booking", label: "Fee and slot booking", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "aarogyasri-health-card-employee",
    title: "Aarogyasri health card / employee or pensioner enrolment",
    checklist: [
      { id: "lab-aarogyasri-health-card-employee-aadhaar", label: "Aadhaar", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "lab-aarogyasri-health-card-employee-employee-pensioner-id-or", label: "Employee/pensioner ID or service/pension proof", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "lab-aarogyasri-health-card-employee-family-details", label: "Family details", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "lab-aarogyasri-health-card-employee-mobile-number", label: "Mobile number", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "lab-aarogyasri-health-card-employee-supporting-scheme-eligibility-proof", label: "Supporting scheme eligibility proof", necessity: "usually", bringOriginal: true, identityDocument: false },
    ],
  },
  {
    id: "sadarem-disability-related-services",
    title: "SADAREM / disability-related services",
    checklist: [
      { id: "lab-sadarem-disability-related-services-aadhaar-id", label: "Aadhaar/ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "lab-sadarem-disability-related-services-address-proof", label: "Address proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "lab-sadarem-disability-related-services-medical-records-and-previous", label: "Medical records and previous disability certificate if any", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
      { id: "lab-sadarem-disability-related-services-photo", label: "Photo", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "lab-sadarem-disability-related-services-referral-assessment-details-as", label: "Referral/assessment details as portal requires", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
  {
    id: "temple-seva-room-booking",
    title: "Temple seva / room booking",
    checklist: [
      { id: "lab-temple-seva-room-booking-devotee-id", label: "Devotee ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "lab-temple-seva-room-booking-mobile-number", label: "Mobile number", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "lab-temple-seva-room-booking-booking-date-and-seva", label: "Booking date and seva/room selection", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "lab-temple-seva-room-booking-payment-method", label: "Payment method", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "lab-temple-seva-room-booking-additional-details-requested-by", label: "Additional details requested by temple", necessity: "usually", bringOriginal: false, identityDocument: false },
    ],
  },
];
