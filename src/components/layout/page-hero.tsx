import type { ReactNode } from "react";
import type { NavLink } from "@/lib/i18n/types";
import { Breadcrumbs } from "./breadcrumbs";
import { Container } from "./container";
import { EYEBROW } from "./page-classes";

// PageHero: the header band of every internal page, in the home page's architectural glassmorphism
// language. Deep Heritage Navy (#081422) with the 48 px blueprint grid (bg-grid-architectural-dark)
// and two restrained ambient washes (Brand Teal left, Brand Crimson right; `.page-hero::before`,
// src/styles/pages.css). It carries the frosted breadcrumb pill, the optional editorial eyebrow (the
// sitewide 2 x 14 px crimson bar plus a tracked uppercase label), the page's only H1 in pale ink,
// the lead, an action row and an optional right column (art, search, a note).
//
// The bottom edge is a clean, direct dark-to-light exit: no veil, no divider. The reeded veil
// (SectionTransition) is only for Light -> Dark joints (docs/11, src/components/ui/section-transition.tsx).
//
// Pure Server Component: no hooks, no client imports, 0 B of client JavaScript. /documents depends
// on that (its JS budget is 15,360 bytes). Nothing in the hero animates: the H1 is the LCP element
// on text-only heroes.

interface PageHeroProps {
  breadcrumbLabel: string;
  crumbs: readonly NavLink[];
  title: ReactNode;
  /** Optional eyebrow above the H1 (an existing dictionary label, e.g. the parent section). */
  kicker?: ReactNode;
  lead?: ReactNode;
  /** Action row, facts or chips under the lead. */
  children?: ReactNode;
  /** Right column from lg (7/5 split); stacks under the copy below lg. */
  aside?: ReactNode;
  /** Widen the aside to a 6/6 split. */
  wideAside?: boolean;
  className?: string;
}

export function PageHero({ breadcrumbLabel, crumbs, title, kicker, lead, children, aside, wideAside = false, className }: PageHeroProps) {
  const copySpan = aside ? (wideAside ? "lg:col-span-6" : "lg:col-span-7") : "";
  const asideSpan = wideAside ? "lg:col-span-6" : "lg:col-span-5";
  return (
    <header className={["page-hero relative isolate overflow-clip bg-navy-950 bg-grid-architectural-dark text-ink-on-dark", className].filter(Boolean).join(" ")}>
      <Container className="relative py-16 lg:py-20">
        {crumbs.length > 0 ? (
          // data-surface="dark": focus rings on the crumb links switch to teal-300 (globals.css).
          <div data-surface="dark" className="page-hero-crumbs inline-flex max-w-full rounded-full border border-white/12 bg-white/[0.06] px-4 py-1.5 backdrop-blur-md">
            <Breadcrumbs label={breadcrumbLabel} items={crumbs} />
          </div>
        ) : null}
        <div className={aside ? "mt-8 grid gap-10 md:mt-10 lg:grid-cols-12 lg:items-start lg:gap-12" : "mt-8 md:mt-10"}>
          <div className={["flex min-w-0 flex-col", aside ? copySpan : "max-w-3xl"].filter(Boolean).join(" ")}>
            {kicker ? (
              <p className={`${EYEBROW} mb-4 inline-flex items-center gap-2.5 text-ink-on-dark/90`}>
                <span aria-hidden="true" className="block h-3.5 w-0.5 shrink-0 bg-brand-crimson" />
                {kicker}
              </p>
            ) : null}
            <h1 className="text-h1 text-ink-on-dark">{title}</h1>
            {lead ? <p className="mt-5 max-w-prose text-body-lg text-slate-on-dark">{lead}</p> : null}
            {children ? <div className="mt-7">{children}</div> : null}
          </div>
          {aside ? <div className={`min-w-0 ${asideSpan}`}>{aside}</div> : null}
        </div>
      </Container>
    </header>
  );
}
