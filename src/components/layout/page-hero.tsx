import type { ReactNode } from "react";
import { SealRule } from "@/components/home/seal-rule";
import { GuillocheDivider } from "@/components/ui/guilloche";
import type { NavLink } from "@/lib/i18n/types";
import { Breadcrumbs } from "./breadcrumbs";
import { Container } from "./container";
import { EYEBROW } from "./page-classes";

// PageHero (PAGE_PLAN-10 §2): the header band of every internal page. A sheet of ruled "pleading
// paper": snow surface with faint 32 px rules that fade out, the SD-1 double margin from lg and the
// SD-3 guilloche edge along the bottom (all decorative, aria-hidden, CSS in src/styles/pages.css).
// It carries the breadcrumbs, the 2 x 40 px seal rule, the page's only H1, the lead, an action row
// and an optional right column (art, search, a note).
//
// Nothing in the hero animates (docs/11 §4 rule 7): the H1 is the LCP element on text-only heroes.

interface PageHeroProps {
  breadcrumbLabel: string;
  crumbs: readonly NavLink[];
  title: ReactNode;
  /** Optional short line above the H1 (an existing dictionary label, e.g. the parent section). */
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
    <header className={["page-hero pleading-margin relative isolate overflow-clip border-b border-navy-900/8 bg-surface-alt", className].filter(Boolean).join(" ")}>
      <div aria-hidden="true" className="page-hero-rules pointer-events-none absolute inset-0 -z-10" />
      <Container className="relative pt-5 pb-12 md:pt-7 md:pb-16 lg:pb-20">
        <Breadcrumbs label={breadcrumbLabel} items={crumbs} />
        <div className={aside ? "mt-8 grid gap-10 md:mt-10 lg:grid-cols-12 lg:items-start lg:gap-12" : "mt-8 md:mt-10"}>
          <div className={["flex min-w-0 flex-col", aside ? copySpan : "max-w-3xl"].filter(Boolean).join(" ")}>
            <SealRule className="mb-4" />
            {kicker ? <p className={`${EYEBROW} mb-3 text-teal-700`}>{kicker}</p> : null}
            <h1 className="text-h1 text-navy-900">{title}</h1>
            {lead ? <p className="mt-5 max-w-prose text-body-lg text-text-secondary">{lead}</p> : null}
            {children ? <div className="mt-7">{children}</div> : null}
          </div>
          {aside ? <div className={`min-w-0 ${asideSpan}`}>{aside}</div> : null}
        </div>
      </Container>
      <GuillocheDivider className="absolute inset-x-0 bottom-0" />
    </header>
  );
}
