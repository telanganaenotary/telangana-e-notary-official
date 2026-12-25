import { SealRule } from "@/components/home/seal-rule";
import type { FeeLine } from "@/lib/domain/services/content-schema";
import { INTL_LOCALE, DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";
import type { ServicesStaticDictionary } from "@/lib/i18n/types";
import { typeRecipe } from "@/styles/tokens";

// FeeGuidance (docs/05 §2.6, docs/02 §5, PAGE_PLAN-10). A labelled list, one item per fee line, each
// with an explicit "Paid to" / "Amount" pair, so it reads the same at 320 px and in the 5-column panel
// (the old 3-column table wrapped every cell). Shows who receives each payment, groups rupees in the Indian system
// (₹1,00,000) and says "shared on request" when no price is confirmed. The static fee display
// note is shown with every fee panel; the optional CMS note sits above it.

type FeeDict = ServicesStaticDictionary["ui"]["fees"];

function fill(template: string, values: Readonly<Record<string, string>>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

/** Exported for tests. Returns the amount text for one fee line. */
export function formatFeeAmount(line: FeeLine, dict: FeeDict["amount"], locale: Locale = DEFAULT_LOCALE): string {
  const nf = new Intl.NumberFormat(INTL_LOCALE[locale], { maximumFractionDigits: 0 });
  const rupees = (n: number) => `₹${nf.format(n)}`;
  const { amountMin: min, amountMax: max } = line;

  switch (line.amountType) {
    case "fixed":
      return min === undefined ? dict.onRequest : fill(dict.fixed, { amount: rupees(min) });
    case "from":
      return min === undefined ? dict.onRequest : fill(dict.from, { amount: rupees(min) });
    case "range":
      if (min !== undefined && max !== undefined) return fill(dict.range, { min: rupees(min), max: rupees(max) });
      return min === undefined ? dict.onRequest : fill(dict.from, { amount: rupees(min) });
    case "actuals":
      return dict.actuals;
    case "on_request":
      return dict.onRequest;
  }
}

interface FeeGuidanceProps {
  lines: readonly FeeLine[];
  /** Optional CMS note (`feeNote`). */
  serviceNote?: string;
  /** The static fee display note (docs/05 §2.6). */
  feeNote: string;
  dict: FeeDict;
  locale?: Locale;
}

export function FeeGuidance({ lines, serviceNote, feeNote, dict, locale = DEFAULT_LOCALE }: FeeGuidanceProps) {
  return (
    <section aria-labelledby="fees-heading" className="flex flex-col">
      <SealRule className="mb-2.5" />
      <h2 id="fees-heading" className="text-h2 font-semibold text-navy-900">
        {dict.heading}
      </h2>
      {lines.length > 0 ? (
        <ul aria-label={dict.caption} className="mt-4 flex flex-col">
          {lines.map((line, index) => (
            <li key={`${index}-${line.label}`} className="border-b border-border-subtle py-4 first:pt-1">
              <p className="font-semibold text-navy-900">{line.label}</p>
              {line.note ? <p className="mt-0.5 text-small text-text-muted">{line.note}</p> : null}
              <dl className="mt-2.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-small">
                <dt className="text-text-muted">{dict.columns.paidTo}</dt>
                <dd className="font-semibold text-text-secondary">{dict.payableTo[line.payableTo]}</dd>
                <dt className="text-text-muted">{dict.columns.amount}</dt>
                <dd className={`font-semibold text-navy-900 ${typeRecipe.figure}`}>{formatFeeAmount(line, dict.amount, locale)}</dd>
              </dl>
            </li>
          ))}
        </ul>
      ) : null}
      {serviceNote ? <p className="mt-4 text-text-secondary">{serviceNote}</p> : null}
      <p className="mt-4 rounded-xl bg-surface-alt p-3.5 text-small text-text-secondary">{feeNote}</p>
    </section>
  );
}