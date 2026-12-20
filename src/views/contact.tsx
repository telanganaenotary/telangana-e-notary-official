import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { SITE, SITE_ADDRESS_LINES } from "@/data/site";
import { readBusinessPhone } from "@/lib/business-phone";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { STATIC_PATHS } from "@/lib/seo/urls";

// Body of /contact (docs/05 7 and 8; Razorpay requires contact details on a live page). The phone
// number appears only once BUSINESS_PHONE_E164 is declared in src/data/site.ts. Until then the
// pending-setup note is shown. The personal WhatsApp number never appears here.

const LINK = "font-semibold text-teal-700 underline underline-offset-4 hover:text-teal-800";

export function renderContact({ lang }: { lang: Locale }) {
  const { common, contact } = getDictionary(lang);
  const phone = readBusinessPhone();
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: contact.title, href: STATIC_PATHS.contact },
  ];

  return (
    <Container className="py-10 md:py-14">
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <Breadcrumbs label={common.breadcrumbs.label} items={crumbs} />
      <div className="mt-6 flex flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-h1 font-semibold tracking-[-0.02em] text-text">{contact.title}</h1>
          <p className="max-w-prose text-body-lg text-text-secondary">{contact.lead}</p>
        </header>

        <section aria-labelledby="contact-office" className="flex flex-col gap-3">
          <h2 id="contact-office" className="text-h2 font-semibold text-text">
            {contact.office.heading}
          </h2>
          <dl className="grid max-w-3xl gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,10rem)_1fr]">
            <dt className="font-semibold text-text">{contact.office.addressLabel}</dt>
            <dd>
              <address className="not-italic text-text-secondary">
                {SITE_ADDRESS_LINES.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
            </dd>
            {SITE.address.postalCode ? (
              <>
                <dt className="font-semibold text-text">{contact.office.pinLabel}</dt>
                <dd className="text-text-secondary">{SITE.address.postalCode}</dd>
              </>
            ) : null}
            <dt className="font-semibold text-text">{contact.office.hoursLabel}</dt>
            <dd className="text-text-secondary">{contact.office.hoursValue}</dd>
          </dl>
        </section>

        <section aria-labelledby="contact-email" className="flex flex-col gap-3">
          <h2 id="contact-email" className="text-h2 font-semibold text-text">
            {contact.emails.heading}
          </h2>
          <ul className="flex max-w-3xl flex-col gap-3">
            {contact.emails.items.map((item) => (
              <li key={item.kind}>
                <span className="font-semibold text-text">{item.label}: </span>
                <a href={`mailto:${SITE.email[item.kind]}`} className={LINK}>
                  {SITE.email[item.kind]}
                </a>
                <span className="block text-small text-text-muted">{item.description}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="contact-phone" className="flex flex-col gap-3">
          <h2 id="contact-phone" className="text-h2 font-semibold text-text">
            {contact.phone.heading}
          </h2>
          {phone ? (
            <p className="max-w-prose text-text-secondary">
              <a href={`tel:${phone}`} className={LINK}>
                {phone}
              </a>
              <span className="block">{contact.phone.configuredNote}</span>
            </p>
          ) : (
            <p className="max-w-prose text-text-secondary">{contact.phone.unavailableNote}</p>
          )}
        </section>

        <section aria-labelledby="contact-callback" className="flex flex-col gap-3">
          <h2 id="contact-callback" className="text-h2 font-semibold text-text">
            {contact.callback.heading}
          </h2>
          {contact.callback.paragraphs.map((paragraph) => (
            <p key={paragraph} className="max-w-prose text-text-secondary">
              {paragraph}
            </p>
          ))}
          <div>
            <ButtonLink href={contact.cta.href}>{contact.cta.label}</ButtonLink>
          </div>
        </section>
      </div>
    </Container>
  );
}
