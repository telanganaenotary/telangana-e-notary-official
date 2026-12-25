import type { ErrorsDictionary } from "@/lib/i18n/types";

// Validation messages (docs/03 A5, tech.md A4). One line each: say what is wrong and how to fix it.
// Keyed by `ErrorKey`: the schema carries the key, the form looks the text up here.

export const errors = {
  // Generic
  "errors.field.invalid": "This value is not valid. Please check it and try again.",
  "errors.field.unknown": "This request has a field we do not recognise. Please reload the page and try again.",
  "errors.field.required": "This field is required.",
  "errors.number.invalid": "Enter a whole number in the allowed range.",
  "errors.quantity.invalid": "Enter a whole number of stamp papers, 1 or more.",
  "errors.amount.invalid": "Enter an amount in rupees within the allowed range.",
  "errors.stampAmount.invalid": "Enter a whole amount in rupees from 10 to 1,000.",
  "errors.age.invalid": "Enter the age in whole years, from 1 to 120.",
  "errors.fsc.invalid": "Enter the FSC number as printed on the card, using letters and digits only.",
  "errors.date.invalid": "Enter a real date.",
  "errors.date.workingDay": "Choose a date from today up to 60 days ahead. The office is closed on Sundays.",

  // Free text
  "errors.text.tooShort": "This is too short. Please add a little more detail.",
  "errors.text.tooLong": "This is too long. Please shorten it.",
  "errors.text.governmentId":
    "This looks like an Aadhaar or PAN number. We never collect these. Please remove it.",

  // Contact
  "errors.name.invalid": "Enter your name using letters only, with no digits or web addresses.",
  "errors.phone.invalid": "Enter a valid mobile number for the selected country.",
  "errors.email.invalid": "Enter a valid email address, such as name@example.com.",
  "errors.email.requiredForPreference": "Enter your email address, because you chose email as your preferred contact.",
  "errors.pin.invalid": "Enter a 6-digit PIN code that does not start with 0.",

  // Consent and acknowledgements
  "errors.consent.required": "Please tick the box to confirm you are 18 or older and agree to the Privacy Notice.",
  "errors.policy.outdated": "The Privacy Notice has changed since this page loaded. Please reload the page and try again.",
  "errors.declaration.required": "Please tick the declaration to continue.",
  "errors.bci.required": "Please read and agree to the Bar Council of India notice before you continue.",
  "errors.advocateReview.required": "Please confirm that the notice is issued only after an advocate reviews it and you approve the final text.",

  // Service details
  "errors.document.titleRequired": "Choose a document from the list or type its name.",
  "errors.catalogue.invalid": "We could not find that document in our list. Choose another or type its name.",
  "errors.checklist.incomplete": "Choose \u201CI have it\u201D or \u201CNeed help\u201D for this item.",
  "errors.checklist.unknownItem": "This item is not part of the selected service. Please reload the page and try again.",

  // Submission metadata
  "errors.submission.invalid": "We could not read your request. Please reload the page and try again.",
} as const satisfies ErrorsDictionary;
