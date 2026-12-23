import Link from "next/link";
import type { CommonDictionary, NavLink } from "@/lib/i18n/types";
import { SERVICE_KEYS, serviceHref } from "@/lib/domain/services/keys";
import { GuillocheDivider } from "@/components/ui/guilloche";
import { Container } from "./container";
import { SealRing } from "./seal-ring";
import { FooterWordmark } from "./wordmark";

// Footer (docs/02 §4.1, docs/11 §6): navy surface with services, documents, legal, support hours and
// email, grievance link, disclaimer and copyright. Service labels are static (tech.md §2). No legal
// business name and no street address here (docs/11 positioning note): see /contact and /legal/*.
// data-surface="dark" switches the focus ring to teal-300 (globals.css).
//
// Decorative layer (all aria-hidden, docs/11 §6): guilloche band on the top edge, the seal with a
// text ring that turns with the page scroll, and the oversized wordmark that rises into view at the bottom. All copy below is unchanged.
// Text colours: navy-100 on navy-900 (12.6:1) and white on navy-900 (14.8:1).

interface FooterProps {
  dict: CommonDictionary["footer"];
  serviceLabels: CommonDictionary["serviceLabels"];
  email: string;
  /** Decorative text around the footer seal: brand and service area (common.footer.sealRingText). */
  sealRingText: string;
}

// Links are at least 44 px tall (docs/02 §7 target size), with no extra gap between rows.
const LINK = "inline-flex min-h-11 items-center underline-offset-4 hover:underline text-navy-100 hover:text-white";
// Column headings use the site's uppercase label style (EYEBROW, PAGE_PLAN-07): teal-300 on navy 7.97:1.
const HEADING = "font-sans text-xs font-semibold tracking-widest uppercase text-teal-300";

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

export function Footer({ dict, serviceLabels, email, sealRingText }: FooterProps) {
  const services = SERVICE_KEYS.map((key) => ({ label: serviceLabels[key], href: serviceHref(key) }));
  const at = email.indexOf("@");

  return (
    <footer data-surface="dark" className="site-footer overflow-clip bg-navy-900 text-navy-100">
      <GuillocheDivider tone="on-dark" />
      <Container className="pt-10 pb-8 md:pt-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <SealRing text={sealRingText} className="mx-auto size-32 md:size-36 lg:col-span-2 lg:mx-0 lg:size-40" />
          {/* Below 480 px: Services full width, Documents and Legal side by side, Contact full width
              (PAGE_PLAN-09 D1, ~260 px shorter). From sm the 2 × 2 grid and from lg the four
              columns are unchanged. */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-x-10 lg:col-span-10 lg:grid-cols-[1fr_1fr_1fr_1.3fr] lg:gap-8">
            <div className="col-span-2 sm:col-span-1">
              <LinkList heading={dict.servicesHeading} links={services} />
            </div>
            <LinkList heading={dict.documents.heading} links={dict.documents.links} />
            <LinkList heading={dict.legal.heading} links={dict.legal.links} />
            <div className="col-span-2 sm:col-span-1">
              <h2 className={HEADING}>{dict.contactHeading}</h2>
              <dl className="mt-3 flex flex-col gap-3">
                <div>
                  <dt className="font-semibold text-white">{dict.hoursLabel}</dt>
                  <dd>{dict.hoursValue}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-white">{dict.emailLabel}</dt>
                  <dd>
                    {/* Breaks only after the @ when the column is narrow (PAGE_PLAN-09 F1). */}
                    <a href={`mailto:${email}`} className={LINK}>
                      <span>
                        {at < 0 ? (
                          email
                        ) : (
                          <>
                            {email.slice(0, at)}@<wbr />
                            {email.slice(at + 1)}
                          </>
                        )}
                      </span>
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
          className="mt-12 flex flex-col gap-6 border-t border-navy-800 pt-8 text-small lg:flex-row lg:items-end lg:justify-between lg:gap-12"
        >
          <div className="lg:flex-1">
            <h2 id="footer-disclaimer" className={HEADING}>
              {dict.disclaimerHeading}
            </h2>
            <div className="mt-3 flex flex-col gap-3">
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
          <p className="lg:shrink-0 lg:whitespace-nowrap">{dict.copyright}</p>
        </section>
      </Container>
      <Container className="pb-3">
        <FooterWordmark />
      </Container>
    </footer>
  );
}
