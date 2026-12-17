// Business identity (product.md). No personal phone number, ever (tech.md §6).
// BUSINESS_PHONE_E164 is declared here, once, as a plain literal when the owner provides the
// dedicated business number. Until then it is absent and no phone number is shown anywhere.

export const SITE = {
  brand: "Telangana eNotary",
  legalName: "Shree Krishna Non Judicial Stamp",
  origin: "https://telanganaenotary.com",
  email: {
    support: "support@telanganaenotary.com",
    privacy: "privacy@telanganaenotary.com",
    grievance: "grievance@telanganaenotary.com",
  },
  address: {
    streetAddress: "Near Rajiv Nagar Board, opposite Forest Office",
    locality: "Sirpur Kagaznagar",
    district: "Komaram Bheem Asifabad",
    region: "Telangana",
    country: "IN",
    postalCode: null, // TBC by the owner (docs/08 Day 2)
  },
  hours: {
    days: "Monday to Saturday",
    opens: "10:00",
    closes: "19:00",
    timeZone: "Asia/Kolkata",
  },
} as const;

/** Office address as display lines (footer, contact, emails). */
export const SITE_ADDRESS_LINES = [
  SITE.address.streetAddress,
  SITE.address.locality,
  `${SITE.address.district} district, ${SITE.address.region}`,
] as const;
