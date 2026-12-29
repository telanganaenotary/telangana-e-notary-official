import Link from "next/link";
import type { ReactNode } from "react";
import { formatBusinessPhone } from "@/lib/business-phone";
import type { SocialNetwork, SocialProfile } from "@/data/site";
import type { CommonDictionary, NavLink } from "@/lib/i18n/types";
import { SERVICE_KEYS, serviceHref } from "@/lib/domain/services/keys";
import { GuillocheDivider } from "@/components/ui/guilloche";
import { Container } from "./container";
import { SealRing } from "./seal-ring";
import { FooterWordmark } from "./wordmark";

// Footer (docs/02 §4.1, docs/11 §6): deep heritage navy canvas (#081422, the hero's) with services,
// documents, legal, support hours and email, grievance link, disclaimer and copyright. Service
// labels are static (tech.md §2). No legal business name and no street address here (docs/11
// positioning note): see /contact and /legal/*. data-surface="dark" switches the focus ring to
// teal-300 (globals.css).
//
// Dark architectural glass (2026-12): a Server Component with CSS only, because the footer ships on
// every route (the /documents JS budget is 15,360 bytes and the CSS budget is 25 KB gzip, so the rules
// are few and reuse the FAQ's: .faq-fade-b for the grid fade and .faq-specular for the top beam, both
// in src/styles/home.css; .footer-washes and .footer-glass are in src/styles/motion.css). All copy,
// links and their order are unchanged.
//
// Decorative layer (all aria-hidden): the top glass rim, the blueprint grid and the two washes, the
// guilloche band, the seal with a text ring that turns with the page scroll behind a frosted halo,
// and the etched-glass wordmark that rises into view at the bottom.
//
// Text colours on #081422: links #cbd5e1 13.1:1, headings #eaf1ff 16.3:1 at 90 %, teal links
// #7bd7bd 9.1:1, copyright #a8b6c8 8.0:1, white 18.4:1.

interface FooterProps {
  dict: CommonDictionary["footer"];
  serviceLabels: CommonDictionary["serviceLabels"];
  email: string;
  /** Business phone in E.164 (src/data/site.ts). Shown in the contact card only; omitted when absent. */
  phones?: readonly string[] | undefined;
  /** Decorative text around the footer seal: brand and service area (common.footer.sealRingText). */
  sealRingText: string;
  /** Social profiles (SITE.social in src/data/site.ts), shown as icon links in the contact card. */
  social: readonly SocialProfile[];
}

// Inline SVG brand glyphs (no image requests, tech.md A8). 24 px viewBox, drawn in currentColor.
const SOCIAL_ICONS: Record<SocialNetwork, ReactNode> = {
  facebook: (
    <path
      fill="currentColor"
      d="M13.5 21.95V14.5h2.55l.38-2.95H13.5V9.67c0-.85.24-1.43 1.46-1.43h1.56V5.6a21 21 0 0 0-2.27-.12c-2.25 0-3.79 1.37-3.79 3.89v2.18H7.9v2.95h2.56v7.45a10 10 0 1 1 3.04 0Z"
    />
  ),
  instagram: (
    <g fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="0.6" fill="currentColor" stroke="none" />
    </g>
  ),
};

// Links are at least 44 px tall (docs/02 §7 target size), with no extra gap between rows. Hover and focus
// turn the text white and add a teal underline (no motion, so nothing to gate for reduced motion).
const LINK =
  "inline-flex min-h-11 items-center rounded-sm text-[#cbd5e1] decoration-teal-on-dark underline-offset-4 hover:text-white hover:underline focus-visible:text-white";
// Teal accent links (email, grievance, full disclaimer): 9.1:1 on navy, white on hover.
const TEAL_LINK =
  "inline-flex min-h-11 items-center rounded-sm text-teal-on-dark underline-offset-4 hover:text-white hover:underline focus-visible:text-white";
// Sitewide architectural eyebrow: a 2 × 12 px crimson bar and tracked uppercase text.
const HEADING = "flex items-center gap-2.5 font-sans text-xs font-semibold tracking-[0.14em] text-[#eaf1ff]/90 uppercase";

function Eyebrow({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className={HEADING}>
      <span aria-hidden="true" className="h-3 w-0.5 shrink-0 bg-brand-crimson" />
      {children}
    </h2>
  );
}

function LinkList({ heading, links }: { heading: string; links: readonly NavLink[] }) {
  return (
    <div>
      <Eyebrow>{heading}</Eyebrow>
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

/** "Monday to Saturday, 10:00 AM to 9:00 PM IST": the time range is set in JetBrains Mono. */
function HoursValue({ value }: { value: string }) {
  const m = /^(.*?,\s)(\d.*)$/.exec(value);
  if (!m) return <>{value}</>;
  return (
    <>
      {m[1]}
      <span className="inline-block font-mono text-small tracking-tight tabular-nums">{m[2]}</span>
    </>
  );
}

export function Footer({ dict, serviceLabels, email, phones, sealRingText, social }: FooterProps) {
  const services = SERVICE_KEYS.map((key) => ({ label: serviceLabels[key], href: serviceHref(key) }));
  const at = email.indexOf("@");

  return (
    <footer data-surface="dark" className="site-footer overflow-clip bg-brand-navy-dark text-[#cbd5e1]">
      {/* Canvas: the 48 px blueprint grid (faded out toward the watermark) and the two quiet washes. */}
      <div aria-hidden="true" className="footer-washes pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden="true" className="faq-fade-b bg-grid-architectural-dark pointer-events-none absolute inset-0 -z-10" />
      {/* Top boundary: 1 px hairline with the specular glass refraction beam centred on it. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/8" />
      <span aria-hidden="true" className="faq-specular pointer-events-none absolute inset-x-0 top-0 mx-auto h-px max-w-5xl" />
      <GuillocheDivider tone="on-dark" />
      <Container className="pt-10 pb-8 md:pt-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          {/* The frosted halo sits behind the seal and its ring; the artwork itself is untouched. */}
          <div className="relative mx-auto size-32 md:size-36 lg:col-span-2 lg:mx-0 lg:size-40">
            <span aria-hidden="true" className="absolute inset-[9%] rounded-full border border-white/10 bg-white/[0.03] shadow-[0_0_40px_-10px_rgba(185,28,28,0.35)]" />
            <SealRing text={sealRingText} className="size-full" />
          </div>
          {/* Below 480 px: Services full width, Documents and Legal side by side, Contact full width
              (PAGE_PLAN-09 D1, ~260 px shorter). From sm the 2 × 2 grid and from lg the four
              columns are unchanged. */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-x-10 lg:col-span-10 lg:grid-cols-[1fr_1fr_1fr_1.3fr] lg:gap-8">
            <div className="col-span-2 sm:col-span-1">
              <LinkList heading={dict.servicesHeading} links={services} />
            </div>
            <LinkList heading={dict.documents.heading} links={dict.documents.links} />
            <LinkList heading={dict.legal.heading} links={dict.legal.links} />
            {/* Concierge card: frosted dark glass (.footer-glass over glass-card-dark). */}
            <div className="glass-card-dark footer-glass col-span-2 rounded-2xl p-5 sm:col-span-1 lg:self-start">
              <Eyebrow>{dict.contactHeading}</Eyebrow>
              <dl className="mt-3 flex flex-col gap-3">
                <div>
                  <dt className="font-semibold text-white">{dict.hoursLabel}</dt>
                  <dd>
                    <HoursValue value={dict.hoursValue} />
                  </dd>
                </div>
                {phones && phones.length > 0 ? (
                  <div>
                    <dt className="font-semibold text-white">{dict.phoneLabel}</dt>
                    <dd>
                      {phones.map((phone) => (
                        <a key={phone} href={`tel:${phone}`} className={`${TEAL_LINK} block`}>
                          {formatBusinessPhone(phone)}
                        </a>
                      ))}
                    </dd>
                  </div>
                ) : null}
                <div>
                  <dt className="font-semibold text-white">{dict.emailLabel}</dt>
                  <dd>
                    {/* Breaks only after the @ when the column is narrow (PAGE_PLAN-09 F1). */}
                    <a href={`mailto:${email}`} className={TEAL_LINK}>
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
              <ul className="mt-1 flex flex-col">
                <li>
                  <Link href={dict.contactLink.href} className={TEAL_LINK}>
                    {dict.contactLink.label}
                  </Link>
                </li>
                <li>
                  <Link href={dict.grievance.href} className={TEAL_LINK}>
                    {dict.grievance.label}
                  </Link>
                </li>
              </ul>
              {social.length > 0 ? (
                <div className="mt-3 border-t border-white/10 pt-3">
                  <p className="font-semibold text-white">{dict.socialHeading}</p>
                  <ul className="mt-2 flex gap-2">
                    {social.map((s) => (
                      <li key={s.network}>
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={dict.socialLabels[s.network]}
                          title={dict.socialLabels[s.network]}
                          className="inline-flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[#cbd5e1] hover:border-teal-300/40 hover:text-white focus-visible:text-white"
                        >
                          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="size-5">
                            {SOCIAL_ICONS[s.network]}
                          </svg>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Legal dock: one frosted panel with a 2 px crimson left edge. */}
        <section
          aria-labelledby="footer-disclaimer"
          data-accent="crimson"
          className="glass-card-dark footer-glass mt-12 rounded-2xl text-small"
        >
          <div className="p-5">
            <Eyebrow id="footer-disclaimer">{dict.disclaimerHeading}</Eyebrow>
            <div className="mt-3 flex max-w-4xl flex-col gap-3">
              {dict.disclaimer.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-x-6 border-t border-white/10 px-5 py-2 sm:flex-row sm:items-center sm:justify-between">
            <p>
              <Link href={dict.disclaimerLink.href} className={TEAL_LINK}>
                {dict.disclaimerLink.label}
                <span aria-hidden="true" className="ml-1.5">
                  →
                </span>
              </Link>
            </p>
            <p className="pb-3 font-mono text-xs tracking-tight text-slate-on-dark sm:pb-0">
              {dict.copyright} • Developed and maintained by{" "}
              <a
                href="https://www.blogspage.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-teal-on-dark hover:text-white hover:underline focus-visible:text-white"
              >
                Blogspage
              </a>
            </p>
          </div>
        </section>
      </Container>
      <Container className="pb-3">
        <FooterWordmark />
      </Container>
    </footer>
  );
}
