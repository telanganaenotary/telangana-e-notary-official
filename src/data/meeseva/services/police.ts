import type { MeeSevaService } from "../types";

/** Police Services. Source: Telangana MeeSeva services and document checklist PDF. */
export const POLICE_SERVICES: readonly MeeSevaService[] = [
  {
    id: "police-character-antecedents-noc",
    title: "Police character / antecedents / NOC certificates",
    checklist: [
      { id: "pol-police-character-antecedents-noc-aadhaar-id", label: "Aadhaar/ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "pol-police-character-antecedents-noc-address-proof", label: "Address proof", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "pol-police-character-antecedents-noc-photo", label: "Photo", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "pol-police-character-antecedents-noc-purpose-employer-authority-letter", label: "Purpose/employer/authority letter", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "pol-police-character-antecedents-noc-details-of-previous-addresses", label: "Details of previous addresses and any vehicle/document particulars relevant to the certificate", necessity: "usually", bringOriginal: true, identityDocument: false },
    ],
  },
  {
    id: "missing-lost-documents",
    title: "Missing / lost documents",
    checklist: [
      { id: "pol-missing-lost-documents-applicant-id", label: "Applicant ID", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "pol-missing-lost-documents-details-of-lost-document", label: "Details of lost document", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "pol-missing-lost-documents-date-place-and-circumstances", label: "Date/place and circumstances", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "pol-missing-lost-documents-police-complaint-fir-or", label: "Police complaint/FIR or acknowledgement if required", necessity: "if_applicable", bringOriginal: false, identityDocument: false },
      { id: "pol-missing-lost-documents-copy-photo-of-lost", label: "Copy/photo of lost document if available", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
    ],
  },
  {
    id: "event-bandobust-permission",
    title: "Event bandobust permission",
    checklist: [
      { id: "pol-event-bandobust-permission-event-application", label: "Event application", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "pol-event-bandobust-permission-venue-noc", label: "Venue NOC", necessity: "usually", bringOriginal: true, identityDocument: false },
      { id: "pol-event-bandobust-permission-date-time-and-expected", label: "Date/time and expected crowd", necessity: "usually", bringOriginal: false, identityDocument: false },
      { id: "pol-event-bandobust-permission-organiser-id-contact", label: "Organiser ID/contact", necessity: "usually", bringOriginal: true, identityDocument: true },
      { id: "pol-event-bandobust-permission-permissions-from-local-authority", label: "Permissions from local authority/fire/traffic where applicable", necessity: "if_applicable", bringOriginal: true, identityDocument: false },
    ],
  },
];
