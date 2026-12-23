import Link from "next/link";
import { HomeIcon } from "@/components/home/home-icons";
import { Container } from "@/components/layout/container";
import { ARROW_NUDGE, CARD, CTA_ON_DARK, EYEBROW, ICON_TILE, INLINE_LINK } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { JsonLd } from "@/components/seo/json-ld";
import { ArrowRightIcon } from "@/components/ui/icons";
import { SITE, SITE_ADDRESS_LINES } from "@/data/site";
import { readBusinessPhone } from "@/lib/business-phone";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { HomeIconName, NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { STATIC_PATHS } from "@/lib/seo/urls";

// Body of /contact (docs/05 §7 and §8; Razorpay requires contact details on a live page;
// PAGE_PLAN-10 §3). The hero carries the call-back card (navy: the quickest way to reach us), then
// three cards: office (address, PIN, hours), email (support, privacy, grievance) and phone. The phone
// number appears only once BUSINESS_PHONE_E164 is declared in src/data/site.ts. Until then the
// pending-setup note is shown. The personal WhatsApp number never appears here.

function CardHead({ icon, id, heading }: { icon: HomeIconName; id: string; heading: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`${ICON_TILE} size-11`}>
        <HomeIcon name={icon} className="size-6" />
      </span>
      <h2 id={id} className="font-display text-2xl leading-tight font-semibold text-navy-900">
        {heading}
      </h2>
    </div>
  );
}

export function renderContact({ lang }: { lang: Locale }) {
  const { common, contact } = getDictionary(lang);
  const phone = readBusinessPhone();
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: contact.title, href: STATIC_PATHS.contact },
  ];

  return (
    <>
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <PageHero
        breadcrumbLabel={common.breadcrumbs.label}
        crumbs={crumbs}
        title={contact.title}
        lead={contact.lead}
        aside={
          <section aria-labelledby="contact-callback" data-surface="dark" className="duo-on-dark relative overflow-hidden rounded-3xl bg-navy-900 p-6 text-white shadow-card sm:p-8">
            <span aria-hidden="true" className="absolute top-0 left-8 h-0.5 w-10 bg-teal-300" />
            <HomeIcon name="callback" className="size-10" />
            <h2 id="contact-callback" className="mt-4 font-display text-2xl leading-tight font-semibold">
              {contact.callback.heading}
            </h2>
            {contact.callback.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-navy-100">
                {paragraph}
              </p>
            ))}
            <Link href={contact.cta.href} className={`${CTA_ON_DARK} group mt-6`}>
              {contact.cta.label}
              <ArrowRightIcon className={ARROW_NUDGE} />
            </Link>
          </section>
        }
      />

      <Container className="py-12 md:py-16">
        <div className="reveal-stagger grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <section aria-labelledby="contact-office" className={`${CARD} p-5 sm:p-7`}>
            <CardHead icon="municipal" id="contact-office" heading={contact.office.heading} />
            <dl className="mt-5 flex flex-col gap-4">
              <div>
                <dt className={`${EYEBROW} text-text-muted`}>{contact.office.addressLabel}</dt>
                <dd className="mt-1">
                  <address className="text-text-secondary not-italic">
                    {SITE_ADDRESS_LINES.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </address>
                </dd>
              </div>
              {SITE.address.postalCode ? (
                <div>
                  <dt className={`${EYEBROW} text-text-muted`}>{contact.office.pinLabel}</dt>
                  <dd className="mt-1 text-text-secondary">{SITE.address.postalCode}</dd>
                </div>
              ) : null}
              <div>
                <dt className={`${EYEBROW} text-text-muted`}>{contact.office.hoursLabel}</dt>
                <dd className="mt-1 font-semibold text-navy-900">{contact.office.hoursValue}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="contact-email" className={`${CARD} p-5 sm:p-7`}>
            <CardHead icon="mail" id="contact-email" heading={contact.emails.heading} />
            <ul className="mt-5 flex flex-col">
              {contact.emails.items.map((item) => (
                <li key={item.kind} className="border-b border-border-subtle py-3 first:pt-0 last:border-b-0 last:pb-0">
                  <p className={`${EYEBROW} text-text-muted`}>{item.label}</p>
                  <a href={`mailto:${SITE.email[item.kind]}`} className={`${INLINE_LINK} -my-2 inline-block py-2 [overflow-wrap:anywhere]`}>
                    {SITE.email[item.kind]}
                  </a>
                  <span className="block text-small text-text-muted">{item.description}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="contact-phone" className={`${CARD} p-5 sm:p-7 md:col-span-2 lg:col-span-1`}>
            <CardHead icon="callback" id="contact-phone" heading={contact.phone.heading} />
            {phone ? (
              <p className="mt-5 text-text-secondary">
                <a href={`tel:${phone}`} className={`${INLINE_LINK} text-lg`}>
                  {phone}
                </a>
                <span className="mt-1 block">{contact.phone.configuredNote}</span>
              </p>
            ) : (
              <p className="mt-5 text-text-secondary">{contact.phone.unavailableNote}</p>
            )}
          </section>
        </div>
      </Container>
    </>
  );
}
