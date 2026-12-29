// Business identity (product.md). No personal phone number, ever (tech.md A6).
// BUSINESS_PHONE_E164 is declared here, once, as a plain literal: the dedicated business number.
// It is shown only in the footer contact card and on /contact (src/lib/business-phone.ts).
//
// TODO(T1.10): the owner has not yet answered every open question. The fields still typed
// `string | null` (or an object | null) are pending; public copy shows PENDING_NOTICE for a missing
// value and omits optional fields (GSTIN, MeeSeva centre ID). When the answers arrive, replace the
// `null` values only. No other file needs to change.

/** The dedicated public business number (not the owner's personal number). Declared once. */
export const BUSINESS_PHONE_E164 = "+918340006050";

/** The second public business number. Declared once; shown beside the first in the footer and on /contact. */
export const BUSINESS_PHONE_2_E164 = "+918340006080";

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
    streetAddress: "H.No. 2-5-709/1, MG Road, Nowgam Basthi",
    locality: "Khagaznagar",
    district: "Asifabad",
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
  // TODO(T1.10): GSTIN, only if the business is registered. Omitted from public copy when null.
  gstin: null as string | null,
  // Grievance complaints are handled by the business itself, reached at the support email address.
  grievanceHandledBy: "Telangana e-Notary",
  // TODO(T1.10): MeeSeva authorised centre ID, only if the operator is an authorised centre.
  // When set, the MeeSeva service note uses the "authorised centre" sentence (docs/05 2.3).
  meesevaAuthorisedCentreId: null as string | null,
  // Official social profiles of the business, linked from the footer. Order is the footer order.
  social: [
    { network: "facebook", url: "https://www.facebook.com/share/1DXxc2N2Gv/" },
    { network: "instagram", url: "https://www.instagram.com/telangana_e_notary/" },
  ],
} as const;

export type SocialNetwork = (typeof SITE.social)[number]["network"];
export type SocialProfile = { readonly network: SocialNetwork; readonly url: string };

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
  `${SITE.address.district} District, ${SITE.address.region}`,
] as const;
