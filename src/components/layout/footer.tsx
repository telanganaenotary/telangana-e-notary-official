import Link from "next/link";
import type { CommonDictionary, NavLink } from "@/lib/i18n/types";
import { SERVICE_KEYS, serviceHref } from "@/lib/domain/services/keys";
import { Container } from "./container";

// Footer (docs/02 §4.1): navy surface with services, documents, legal, office details,
// grievance link, disclaimer and copyright. Service labels are static (tech.md §2).
// data-surface="dark" switches the focus ring to teal-300 (globals.css).

interface FooterProps {
  dict: CommonDictionary["footer"];
  serviceLabels: CommonDictionary["serviceLabels"];
  addressLines: readonly string[];
  email: string;
}

const LINK = "underline-offset-4 hover:underline text-navy-100 hover:text-white";

function LinkList({ heading, links }: { heading: string; links: readonly NavLink[] }) {
  return (
    <div>
      <h2 className="font-sans text-body font-semibold text-white">{heading}</h2>
      <ul className="mt-3 flex flex-col gap-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className={LINK}>
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Footer({ dict, serviceLabels, addressLines, email }: FooterProps) {
  const services = SERVICE_KEYS.map((key) => ({ label: serviceLabels[key], href: serviceHref(key) }));

  return (
    <footer data-surface="dark" className="bg-navy-900 text-navy-100">
      <Container className="py-12 md:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <LinkList heading={dict.servicesHeading} links={services} />
          <LinkList heading={dict.documents.heading} links={dict.documents.links} />
          <LinkList heading={dict.legal.heading} links={dict.legal.links} />
          <div>
            <h2 className="font-sans text-body font-semibold text-white">{dict.contactHeading}</h2>
            <dl className="mt-3 flex flex-col gap-3">
              <div>
                <dt className="font-semibold text-white">{dict.addressLabel}</dt>
                <dd>
                  <address className="not-italic">
                    {addressLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </address>
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-white">{dict.hoursLabel}</dt>
                <dd>{dict.hoursValue}</dd>
              </div>
              <div>
                <dt className="font-semibold text-white">{dict.emailLabel}</dt>
                <dd>
                  <a href={`mailto:${email}`} className={LINK}>
                    {email}
                  </a>
                </dd>
              </div>
            </dl>
            <p className="mt-3">
              <Link href={dict.grievance.href} className={LINK}>
                {dict.grievance.label}
              </Link>
            </p>
          </div>
        </div>

        <section aria-labelledby="footer-disclaimer" className="mt-12 border-t border-navy-800 pt-8 text-small">
          <h2 id="footer-disclaimer" className="font-sans text-body font-semibold text-white">
            {dict.disclaimerHeading}
          </h2>
          <div className="mt-3 flex max-w-prose flex-col gap-3">
            {dict.disclaimer.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <p>
              <Link href={dict.disclaimerLink.href} className={LINK}>
                {dict.disclaimerLink.label}
              </Link>
            </p>
          </div>
          <p className="mt-8">{dict.copyright}</p>
        </section>
      </Container>
    </footer>
  );
}
