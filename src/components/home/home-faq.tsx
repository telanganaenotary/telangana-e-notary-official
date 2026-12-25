import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ArrowRightIcon, ChevronDownIcon } from "@/components/ui/icons";
import type { HomeDictionary } from "@/lib/i18n/types";
import { CTA_PRIMARY, EYEBROW, H2 } from "./classes";
import { HomeIcon } from "./home-icons";
import { SealRule } from "./seal-rule";

// FAQ, section 6 (docs/11 Amendment A2): asymmetric 4/8 split. The left column (sticky from lg)
// carries the heading, support hours and email, and a request CTA. The right column is native
// <details> cards: zero JS, keyboard-operable, the chevron rotates with the `open` state.

interface HomeFaqProps {
  faq: HomeDictionary["faq"];
  hours: { label: string; value: string };
  email: string;
}

export function HomeFaq({ faq, hours, email }: HomeFaqProps) {
  return (
    <section aria-labelledby="home-faq" className="bg-surface-alt py-16 md:py-24">
      <Container className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
          <SealRule className="mb-3" />
          <h2 id="home-faq" className={`${H2} text-navy-900`}>
            {faq.heading}
          </h2>
          <p className="mt-3 text-text-secondary">{faq.intro}</p>
          {/* Each dt/dd pair sits in one plain div (the only wrapper a dl allows). The decorative icon
              is inside the dt, pinned in the row's 2.25 rem left gutter, so the layout is unchanged. */}
          <dl className="mt-6 flex flex-col gap-4 border-t border-border-subtle pt-5">
            <div className="relative pl-9">
              <dt className={`${EYEBROW} text-text-muted`}>
                <HomeIcon name="clock" className="absolute top-0.5 left-0 size-6" />
                {hours.label}
              </dt>
              <dd className="mt-0.5 font-semibold text-navy-900">{hours.value}</dd>
            </div>
            <div className="relative min-w-0 pl-9">
              <dt className={`${EYEBROW} text-text-muted`}>
                <HomeIcon name="mail" className="absolute top-0.5 left-0 size-6" />
                {faq.emailLabel}
              </dt>
              <dd className="mt-0.5">
                {/* -my-3 + py-3 makes a 44 px tap target without moving the layout (PAGE_PLAN-09 F1). */}
                <a href={`mailto:${email}`} className="-my-3 inline-block py-3 text-small font-semibold [overflow-wrap:anywhere] text-teal-700 sm:text-body underline underline-offset-4 hover:text-teal-800">
                  {email}
                </a>
              </dd>
            </div>
          </dl>
          <Link href={faq.cta.href} className={`${CTA_PRIMARY} group mt-7`}>
            {faq.cta.label}
            <ArrowRightIcon className="size-5 transition-transform duration-300 motion-safe:group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="flex flex-col gap-3 lg:col-span-8">
          {faq.items.map((item) => (
            <details
              key={item.question}
              className="group rounded-2xl border border-border-subtle bg-surface shadow-sm transition-[border-color,box-shadow] duration-300 open:border-teal-700/40 open:shadow-md"
            >
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-semibold text-navy-900 sm:px-6 [&::-webkit-details-marker]:hidden">
                <span>{item.question}</span>
                <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-700/15 transition-transform duration-300 group-open:rotate-180">
                  <ChevronDownIcon className="size-4" />
                </span>
              </summary>
              <div className="px-5 pb-5 sm:px-6">
                <p className="max-w-prose border-t border-border-subtle pt-4 text-text-secondary">{item.answer}</p>
              </div>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}
