import { Accordion } from "@/components/ui/accordion";
import type { FaqItem } from "@/lib/domain/services/content-schema";

// ServiceFaq (docs/02 §5): one native <details> per question. Renders nothing without FAQs.

export function ServiceFaq({ faqs, heading }: { faqs: readonly FaqItem[]; heading: string }) {
  if (faqs.length === 0) return null;
  return (
    <section aria-labelledby="faq-heading" className="flex flex-col gap-2">
      <h2 id="faq-heading" className="text-h2 font-semibold text-text">
        {heading}
      </h2>
      <div className="border-t border-border-subtle">
        {faqs.map((faq, index) => (
          <Accordion key={`${index}-${faq.question}`} summary={faq.question}>
            <p className="max-w-prose">{faq.answer}</p>
          </Accordion>
        ))}
      </div>
    </section>
  );
}
