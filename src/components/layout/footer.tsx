import Link from "next/link";
import type { CommonDictionary, NavLink } from "@/lib/i18n/types";
import { SERVICE_KEYS, serviceHref } from "@/lib/domain/services/keys";
import { GuillocheDivider } from "@/components/ui/guilloche";
import { Container } from "./container";
import { SealRing } from "./seal-ring";
import { SignatureStroke } from "./signature-stroke";
import { FooterWordmark } from "./wordmark";

// Footer (docs/02 §4.1, docs/11 §6): navy surface with services, documents, legal, office details,
// grievance link, disclaimer and copyright. Service labels are static (tech.md §2).
// data-surface="dark" switches the focus ring to teal-300 (globals.css).
//
// Decorative layer (all aria-hidden, docs/11 §6): guilloche band on the top edge, the seal with a
// text ring that turns with the page scroll, a signature stroke that draws beside the copyright,
// and the oversized wordmark that rises into view at the bottom. All copy below is unchanged.
// Text colours: navy-100 on navy-900 (12.6:1) and white on navy-900 (14.8:1).

interface FooterProps {
  dict: CommonDictionary["footer"];
  serviceLabels: CommonDictionary["serviceLabels"];
  addressLines: readonly string[];
  email: string;
  /** Text around the footer seal: business name and town (factual, from src/data/site.ts). */
  sealRingText: string;
}

// Links are at least 44 px tall (docs/02 §7 target size), with no extra gap between rows.
const LINK = "inline-flex min-h-11 items-center underline-offset-4 hover:underline text-navy-100 hover:text-white";
const HEADING = "font-sans text-body font-semibold text-white";

function LinkList({ heading, links }: { heading: string; links: readonly NavLink[] }) {
  return (
    <div>
      <h2 className={HEADING}>{heading}</h2>
      <ul className="mt-2 flex flex-col">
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

export function Footer({ dict, serviceLabels, addressLines, email, sealRingText }: FooterProps) {
  const services = SERVICE_KEYS.map((key) => ({ label: serviceLabels[key], href: serviceHref(key) }));

  return (
    <footer data-surface="dark" className="site-footer overflow-clip bg-navy-900 text-navy-100">
      <GuillocheDivider tone="on-dark" />
      <Container className="pt-10 pb-8 md:pt-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <SealRing text={sealRingText} className="mx-auto size-32 md:size-36 lg:col-span-2 lg:mx-0 lg:size-40" />
          <div className="grid gap-10 sm:grid-cols-2 lg:col-span-10 lg:grid-cols-[1fr_1fr_1fr_1.3fr] lg:gap-8">
            <LinkList heading={dict.servicesHeading} links={services} />
            <LinkList heading={dict.documents.heading} links={dict.documents.links} />
            <LinkList heading={dict.legal.heading} links={dict.legal.links} />
            <div>
              <h2 className={HEADING}>{dict.contactHeading}</h2>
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
                    <a href={`mailto:${email}`} className={`${LINK} break-all`}>
                      {email}
                    </a>
                  </dd>
                </div>
              </dl>
              <p className="mt-1">
                <Link href={dict.grievance.href} className={LINK}>
                  {dict.grievance.label}
                </Link>
              </p>
            </div>
          </div>
        </div>

        <section
          aria-labelledby="footer-disclaimer"
          className="mt-12 grid gap-8 border-t border-navy-800 pt-8 text-small lg:grid-cols-12 lg:gap-8"
        >
          <div className="lg:col-span-8">
            <h2 id="footer-disclaimer" className={HEADING}>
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
          </div>
          <div className="flex flex-col items-start gap-2 lg:col-span-4 lg:items-end lg:justify-end">
            <SignatureStroke late className="h-auto w-40 md:w-48" />
            <p>{dict.copyright}</p>
          </div>
        </section>
      </Container>
      <Container className="pb-3">
        <FooterWordmark />
      </Container>
    </footer>
  );
}
