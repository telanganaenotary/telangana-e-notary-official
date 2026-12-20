import type { FeeLine } from "@/lib/domain/services/content-schema";
import { INTL_LOCALE, DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";
import type { ServicesStaticDictionary } from "@/lib/i18n/types";

// FeeGuidance (docs/05 §2.6, docs/02 §5). Accessible table: column headers `th scope="col"`, each
// fee label `th scope="row"`. Shows who receives each payment, groups rupees in the Indian system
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
    <section aria-labelledby="fees-heading" className="flex flex-col gap-4">
      <h2 id="fees-heading" className="text-h2 font-semibold text-text">
        {dict.heading}
      </h2>
      {lines.length > 0 ? (
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{dict.caption}</caption>
          <thead>
            <tr className="border-b border-border-control">
              <th scope="col" className="py-2 pr-3 font-semibold">
                {dict.columns.item}
              </th>
              <th scope="col" className="py-2 pr-3 font-semibold">
                {dict.columns.paidTo}
              </th>
              <th scope="col" className="py-2 font-semibold">
                {dict.columns.amount}
              </th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => (
              <tr key={`${index}-${line.label}`} className="border-b border-border-subtle align-top">
                <th scope="row" className="py-3 pr-3 font-semibold">
                  {line.label}
                  {line.note ? <span className="mt-1 block text-small font-normal text-text-muted">{line.note}</span> : null}
                </th>
                <td className="py-3 pr-3">{dict.payableTo[line.payableTo]}</td>
                <td className="py-3">{formatFeeAmount(line, dict.amount, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {serviceNote ? <p>{serviceNote}</p> : null}
      <p className="text-small text-text-secondary">{feeNote}</p>
    </section>
  );
}
