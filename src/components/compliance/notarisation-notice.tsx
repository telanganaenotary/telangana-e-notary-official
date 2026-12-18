import { StatutoryNote } from "./statutory-note";

// In-person notarisation notice (docs/05 §2.1, Notaries Act 1952) for the notarise-now and
// affidavit pages. The copy is code-sourced and passed in by the page (for example
// `forms.notarise.inPersonNote`), so the wording lives in the dictionaries only.

export function NotarisationNotice({ text, className }: { text: string; className?: string }) {
  return <StatutoryNote className={className}>{text}</StatutoryNote>;
}
