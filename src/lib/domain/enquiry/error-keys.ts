// Validation message keys (tech.md A4). Every Zod message in schema.ts is one of these dictionary
// keys, never an English sentence, so Telugu can be added in Phase 2 without touching the schema.
// The dictionary that turns a key into text is src/content/en/errors (T5.29), typed over `ErrorKey`.
// Pure TypeScript with no imports: safe for the client bundle.

export const ERROR_KEYS = [
  // Generic
  "errors.field.invalid", // wrong type, or a value outside the allowed set
  "errors.field.unknown", // a key the schema does not define
  "errors.field.required",
  "errors.number.invalid",
  "errors.quantity.invalid",
  "errors.amount.invalid",
  "errors.stampAmount.invalid", // e-Bond "Another amount": whole rupees, 10 to 1,000
  "errors.age.invalid", // a party's age: whole years, 1 to 120
  "errors.fsc.invalid", // MeeSeva FSC (ration card) number: letters and digits only
  "errors.date.invalid",
  "errors.date.workingDay", // not a working day within the next 60 days (IST)
  // Free text
  "errors.text.tooShort",
  "errors.text.tooLong",
  "errors.text.governmentId", // looks like an Aadhaar or PAN value, which we never collect
  // Contact
  "errors.name.invalid",
  "errors.phone.invalid",
  "errors.email.invalid",
  "errors.email.requiredForPreference",
  "errors.pin.invalid",
  // Consent and acknowledgements
  "errors.consent.required",
  "errors.policy.outdated", // the page was loaded before the privacy notice changed: reload
  "errors.declaration.required",
  "errors.bci.required",
  "errors.advocateReview.required",
  // Service details
  "errors.document.titleRequired",
  "errors.catalogue.invalid",
  "errors.checklist.incomplete", // an item of the MeeSeva service was not answered
  "errors.checklist.unknownItem", // an answer for an item the service does not have
  // Submission metadata (bot checks, idempotency)
  "errors.submission.invalid",
] as const;

export type ErrorKey = (typeof ERROR_KEYS)[number];

const ERROR_KEY_SET: ReadonlySet<string> = new Set(ERROR_KEYS);

export function isErrorKey(value: unknown): value is ErrorKey {
  return typeof value === "string" && ERROR_KEY_SET.has(value);
}
