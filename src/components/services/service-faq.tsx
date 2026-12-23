import { SectionHeading } from "@/components/layout/section-heading";
import { ChevronDownIcon } from "@/components/ui/icons";
import type { FaqItem } from "@/lib/domain/services/content-schema";

// ServiceFaq (docs/02 §5, PAGE_PLAN-10): one native <details> card per question, the home FAQ's
// style (zero JS, keyboard-operable, the chevron rotates with the `open` state). Renders nothing
// without FAQs.

export function ServiceFaq({ faqs, heading }: { faqs: readonly FaqItem[]; heading: string }) {
  if (faqs.length === 0) return null;
  return (
    <section aria-labelledby="faq-heading" className="flex flex-col">
      <SectionHeading id="faq-heading" title={heading} size="panel" />
      <div className="mt-5 flex flex-col gap-3">
        {faqs.map((faq, index) => (
          <details
            key={`${index}-${faq.question}`}
            className="group rounded-2xl border border-border-subtle bg-surface shadow-sm transition-[border-color,box-shadow] duration-300 open:border-teal-700/40 open:shadow-md"
          >
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-semibold text-navy-900 [&::-webkit-details-marker]:hidden">
              <span>{faq.question}</span>
              <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-700/15 transition-transform duration-300 ring-inset group-open:rotate-180">
                <ChevronDownIcon className="size-4" />
              </span>
            </summary>
            <div className="px-5 pb-5">
              <p className="max-w-prose border-t border-border-subtle pt-4 text-text-secondary">{faq.answer}</p>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
