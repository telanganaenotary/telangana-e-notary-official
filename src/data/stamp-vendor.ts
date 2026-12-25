// Stamp vendor licence (owner-verified against the licence certificate, 2026-12). Shown on /legality
// only: never on the home page, a service page, About or the Disclaimer. Kept out of src/data/site.ts
// because client components import that file, and this text must not ship in their JavaScript.
export const STAMP_VENDOR = {
  holder: "Ranjeet Yadav",
  licenceNo: "19-01-007/2026",
  issuedBy: "the Office of the District Registrar, Adilabad",
  issuedOn: "06-07-2026",
  validFrom: "07-07-2026",
  validTo: "31-12-2028",
  scope: "Non-Judicial and Judicial stamps under the Indian Stamp Act, 1899. Not authorised to vend Insurance stamps",
} as const;