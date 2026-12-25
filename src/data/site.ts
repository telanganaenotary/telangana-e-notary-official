// Business identity (product.md). No personal phone number, ever (tech.md A6).
// BUSINESS_PHONE_E164 is declared here, once, as a plain literal when the owner provides the
// dedicated business number. Until then it is absent and no phone number is shown anywhere.
//
// TODO(T1.10): the owner has not yet answered the open questions. The fields marked below are
// typed `string | null` (or an object | null). Public copy shows PENDING_NOTICE for a missing
// licence number or grievance officer and omits optional fields (GSTIN, MeeSeva centre ID).
// When the answers arrive, replace the `null` values only. No other file needs to change.

/** The one public email address: support, privacy requests and grievances all come here. */
const PUBLIC_EMAIL = "support@telanganaenotary.com";

export const SITE = {
  brand: "Telangana e-Notary",
  legalName: "Shree Krishna Non Judicial Stamp",
  proprietor: "Ranjeet Yadav",
  origin: "https://telanganaenotary.com",
  // `privacy` and `grievance` are kept as aliases so `SITE.email[kind]` keeps type-checking.
  // Public copy should use `SITE.email.support`.
  email: {
    support: PUBLIC_EMAIL,
    privacy: PUBLIC_EMAIL,
    grievance: PUBLIC_EMAIL,
  },
  address: {
    streetAddress: "Near Rajiv Nagar Board, opposite Forest Office",
    locality: "Sirpur Kagaznagar",
    district: "Komaram Bheem Asifabad",
    region: "Telangana",
    country: "IN",
    // PIN code (schema.org `postalCode`). TODO(T1.10): owner to confirm (docs/08 Day 2).
    postalCode: null as string | null,
  },
  hours: {
    days: "Monday to Saturday",
    opens: "10:00",
    closes: "21:00",
    timeZone: "Asia/Kolkata",
  },
  // TODO(T1.10): Licence number of the non-judicial stamp vendor licence (docs/05 4).
  stampVendorLicenceNo: null as string | null,
  // TODO(T1.10): GSTIN, only if the business is registered. Omitted from public copy when null.
  gstin: null as string | null,
  // TODO(T1.10): Grievance Officer name and designation (may be the proprietor), docs/05 7.
  grievanceOfficer: null as { name: string; designation: string } | null,
  // TODO(T1.10): MeeSeva authorised centre ID, only if the operator is an authorised centre.
  // When set, the MeeSeva service note uses the "authorised centre" sentence (docs/05 2.3).
  meesevaAuthorisedCentreId: null as string | null,
} as const;

/** Shown wherever a required owner detail has not been supplied yet. */
export const PENDING_NOTICE = "To be updated prior to launch";

/** The value when present, otherwise PENDING_NOTICE. */
export function orPending(value: string | null | undefined): string {
  return value && value.trim().length > 0 ? value : PENDING_NOTICE;
}

/**
 * Office address as display lines. Shown only on /contact, /legal/* and in emails: never on the
 * home page, header or footer (business positioning amendment, docs/11 header note).
 */
export const SITE_ADDRESS_LINES = [
  SITE.address.streetAddress,
  SITE.address.locality,
  `${SITE.address.district} district, ${SITE.address.region}`,
] as const;
