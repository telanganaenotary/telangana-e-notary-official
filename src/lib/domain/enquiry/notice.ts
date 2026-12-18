// The text a customer saw when they consented (docs/05 A6.3). Its SHA-256 is stored as
// `noticeTextSha256` in every consent proof, so a later change to the copy is detectable.
// Pure TypeScript: takes the dictionary slice as an argument and imports nothing.

export interface ConsentCopy {
  readonly shortNotice: readonly { readonly text: string }[];
  readonly privacyLabel: string;
  readonly whatsappLabel: string;
}

/** Short notice, then the required label, then the optional label, one per line. Links and bold are markup, not text. */
export function consentNoticeText(copy: ConsentCopy): string {
  return [copy.shortNotice.map((segment) => segment.text).join(""), copy.privacyLabel, copy.whatsappLabel].join("\n");
}
