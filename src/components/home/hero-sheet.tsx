import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon } from "@/components/ui/icons";
import { DENOMINATIONS } from "@/data/stamp/denominations";
import type { HomeDictionary } from "@/lib/i18n/types";
import { ARROW_LINK, ARROW_NUDGE, EYEBROW } from "./classes";
import { HeroStamp } from "./hero-stamp";
import { HomeIcon } from "./home-icons";

// The hero's one object (docs/plans/HOME-REDESIGN-2026-12.md §C, Task 5): a single sheet of stamp
// paper that carries every secondary hero fact. Server Component.
// Crimson (docs/11 D6) appears only as the paper's artwork: its tint, band and edge, the bookmark
// ribbon and the ink stamp. Never on text: the microprint is navy.
//
// Real HTML text, in DOM order: (1) the denomination box with the stamp-paper fact, (2) clauses 1–3
// with the three assurances, (3) the airmail label with the NRI desk, (4) the register with the
// request lifecycle (label, caption, 4 steps, reference chip) and the Pause/Play control.
// Decorative and aria-hidden: the guilloche band with its service microprint, the NON-JUDICIAL band
// and face-value words, the AGREEMENT title, the affidavit sheet's edge behind, the margin rules,
// the signature and the crimson ink stamp (docs/11 D6: crimson only on sealed artefacts, here the
// stamp, the paper's tint and the ribbon).
// D8: no emblem, no "INDIA", "BHARAT", "Government" or "Revenue", no Hindi or Telugu script, no
// serials, barcodes, QR codes or holograms. The words come from home.ts (`lifecycle.art`).
// Motion lives in home.css (`.hero-sheet`, `.sheet-back`, `.sheet-sign`, `.sheet-stamp`,
// `.reg-tick` on scroll; `.sheet-press`, `.sheet-ripple` in the ambient loop); the resting styles
// are the finished sheet: every step ticked, signed, the stamp pressed.

type Hero = HomeDictionary["hero"];

/** Tick box beside each lifecycle step. The tick is drawn with stroke-dashoffset (home.css). */
function Tick() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className="size-5 shrink-0">
      <rect x="1" y="1" width="18" height="18" rx="3" fill="none" className="stroke-navy-900/25" strokeWidth="1.2" />
      <path d="M4.5 10.5c1.4 1 2.5 2.3 3.6 3.8C10 10.6 12.4 7.7 15.8 5.2" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="reg-tick stroke-teal-700" />
    </svg>
  );
}

/** The signature over the signing line (decorative). */
function Signature() {
  return (
    <svg viewBox="0 0 180 44" aria-hidden="true" focusable="false" className="h-11 w-44">
      <path
        d="M6 34c7-12 12-23 17-20s-6 20 1 17 10-16 15-12-2 12 5 10 9-9 14-7 4 6 12 3 12-4 22-5M96 26c10-2 24-3 40 1"
        fill="none"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        className="sheet-sign stroke-navy-900"
      />
      <path d="M2 40h176" className="stroke-navy-900/35" strokeWidth="0.8" />
    </svg>
  );
}

export function HeroSheet({ hero, control }: { hero: Hero; control?: ReactNode }) {
  const { lifecycle, assurances } = hero;
  const { art, facts } = lifecycle;
  const [first] = DENOMINATIONS;
  const last = DENOMINATIONS.at(-1) ?? first;
  const microprint = Array.from({ length: 6 }, () => art.deskStamp.join(" \u00b7 ")).join(" \u00b7 ");

  return (
    <div className="hero-sheet relative mx-auto w-full max-w-[60rem]">
      {/* The affidavit behind: only its top edge and title show above the stamp paper. */}
      <div aria-hidden="true" className="sheet-back absolute inset-x-[4%] -top-5 h-24 rounded-[3px] border border-navy-900/10 bg-white shadow-sm sm:-top-7">
        <span className="absolute top-2 right-6 font-display text-[0.6875rem] font-semibold tracking-[0.3em] text-navy-900/85 sm:top-2.5">{art.affidavitTitle}</span>
      </div>

      {/* `overflow-clip`, not `overflow-hidden`: a hidden-overflow box is a scroll container, and the
          register's and signature's view timelines would track it (it never scrolls) instead of the page. */}
      <div className="sheet-paper relative overflow-clip rounded-[4px] border border-crimson-700/20 bg-paper shadow-[0_1px_2px_rgb(15_41_66/0.08),0_24px_48px_-24px_rgb(15_41_66/0.35)]">
        {/* Guilloche band with the service microprint, the NON-JUDICIAL band and face-value words. */}
        <div aria-hidden="true" className="sheet-band relative h-16 overflow-hidden border-b border-crimson-700/15 bg-crimson-50 sm:h-20">
          <span className="doc-band absolute inset-x-0 top-2 h-12 text-crimson-300 opacity-60 sm:h-16" />
          <span className="absolute inset-x-0 top-1 truncate text-center font-sans text-[0.5rem] leading-none font-semibold tracking-[0.25em] whitespace-nowrap text-navy-900/45 uppercase">
            {microprint}
          </span>
          <span className="absolute inset-x-0 bottom-1.5 flex items-center justify-center gap-2 font-display text-[0.5625rem] font-bold tracking-[0.18em] whitespace-nowrap text-navy-900 uppercase sm:gap-3 sm:text-xs sm:tracking-[0.35em]">
            <span>{art.stampPaper.band}</span>
            <span className="h-px w-4 bg-navy-900/30 sm:w-6" />
            <span>{art.stampPaper.words}</span>
          </span>
        </div>
        {/* Bookmark ribbon (D6), clear of the band's centred words. */}
        <span aria-hidden="true" className="stage-bookmark absolute top-0 right-[6%] h-12 w-2.5 bg-crimson-700 sm:right-[12%] sm:h-14" />
        {/* SD-1 margin rules on the paper. */}
        <span aria-hidden="true" className="absolute inset-y-0 left-4 hidden w-[3px] border-x border-crimson-700/15 sm:block lg:left-8" />

        <p aria-hidden="true" className="mt-6 text-center font-display text-sm font-semibold tracking-[0.45em] text-navy-900/70 sm:mt-8">
          {art.sheetTitle}
        </p>

        <div className="grid gap-8 px-5 pt-6 pb-6 sm:px-10 sm:pt-8 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-8 lg:px-16 lg:pt-10">
          {/* (1) Denomination box: the stamp-paper fact, where face value sits on real stamp paper. */}
          <dl className="sheet-denomination self-start rounded-[3px] border border-double border-navy-900/40 bg-white/70 p-4 [border-width:3px] lg:col-span-4 lg:col-start-9 lg:row-start-1">
            <dt className={`${EYEBROW} text-text-secondary`}>{facts.stampPaper.label}</dt>
            <dd className="mt-2">
              <p className="font-display text-[2rem] leading-none font-medium tracking-[-0.02em] text-navy-900 tabular-nums">
                {`${first.label}\u2013${last.label}`} <span className="font-sans text-small font-normal tracking-normal whitespace-nowrap text-text-secondary">{facts.stampPaper.unit}</span>
              </p>
              <p className="mt-2 text-small text-text-secondary">{facts.stampPaper.note}</p>
            </dd>
          </dl>

          {/* (2) Clauses 1–3: the assurances. */}
          <ol className="sheet-clauses lg:col-span-7 lg:row-start-1">
            {assurances.map((item, index) => (
              <li key={item.label} className="flex items-center gap-4 border-b border-navy-900/10 py-3.5 first:pt-0">
                <span aria-hidden="true" className="w-6 shrink-0 font-display text-xl font-semibold text-teal-700 tabular-nums">
                  {`${index + 1}.`}
                </span>
                <HomeIcon name={item.icon} className="size-6 shrink-0" />
                <span className="text-body-lg leading-snug font-medium text-balance text-navy-900">{item.label}</span>
              </li>
            ))}
          </ol>

          {/* Signature and the crimson ink stamp over it (decorative). Shown at every width: the
              stamp carries the ambient loop. */}
          <div aria-hidden="true" className="sheet-signoff relative flex min-h-24 items-end lg:col-span-6 lg:row-start-2">
            <Signature />
            <div className="sheet-stamp absolute -top-4 left-28 w-24 -rotate-[8deg] sm:-top-6 sm:left-32 sm:w-28 lg:w-32">
              <span className="sheet-ripple pointer-events-none absolute inset-[6%] rounded-full border-2 border-crimson-700" />
              <span className="sheet-press block">
                <HeroStamp id="hero-sheet-stamp" text={art.stampText} className="relative block h-auto w-full" />
              </span>
            </div>
          </div>

          {/* (3) Airmail label: the NRI desk. */}
          <div className="sheet-airmail self-start rounded-[3px] p-[6px] lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:-rotate-[1.5deg]">
            <div className="rounded-[2px] bg-white px-4 pt-3 pb-1">
              <p className={`${EYEBROW} text-text-secondary`}>{facts.nriDesk.label}</p>
              {/* The separator closes each item except the last, so a wrapped line never starts with a dot. */}
              <ul className="mt-1.5 flex flex-wrap font-display text-2xl leading-snug font-medium text-navy-900">
                {facts.nriDesk.countries.map((country, index, all) => (
                  <li key={country}>
                    {country}
                    {index < all.length - 1 ? (
                      <span aria-hidden="true" className="px-2 text-navy-900/35">
                        &middot;
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
              <Link href={facts.nriDesk.link.href} className={`${ARROW_LINK} text-small`}>
                {facts.nriDesk.link.label}
                <ArrowRightIcon className={ARROW_NUDGE} />
              </Link>
            </div>
          </div>
        </div>

        {/* (4) Register: the request lifecycle, ruled off at the foot of the sheet. */}
        <div className="sheet-register border-t-[3px] border-double border-navy-900/25 bg-white/60 px-5 pt-5 pb-6 sm:px-10 lg:px-16">
          {/* Wraps when narrow: the caption keeps at least 15 rem and the chip and toggle drop below it. */}
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
            <div className="min-w-[min(100%,15rem)] flex-1">
              <p className={`${EYEBROW} text-teal-700`}>{lifecycle.label}</p>
              <p id="hero-register-caption" className="mt-1 text-body leading-snug font-semibold text-balance text-navy-900">
                {lifecycle.caption}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <p aria-hidden="true" className="hidden rounded-[2px] bg-navy-900 px-2 py-1 text-xs leading-tight font-semibold tracking-wide text-white tabular-nums sm:block">
                {art.refChip}
              </p>
              {control}
            </div>
          </div>
          <ol aria-labelledby="hero-register-caption" className="mt-4 grid gap-x-4 gap-y-3 min-[30rem]:grid-cols-2 lg:grid-cols-4">
            {lifecycle.steps.map((step, index) => (
              <li key={step} className="reg-step flex items-center gap-2.5 border-t-2 border-navy-900/10 pt-3 text-small leading-snug font-semibold text-navy-900">
                <Tick />
                <span>
                  <span aria-hidden="true" className="mr-1 text-teal-700 tabular-nums">{`0${index + 1}`}</span>
                  {step}
                </span>
              </li>
            ))}
          </ol>
          <p aria-hidden="true" className="mt-4 inline-flex rounded-[2px] bg-navy-900 px-2 py-1 text-xs leading-tight font-semibold tracking-wide text-white tabular-nums sm:hidden">
            {art.refChip}
          </p>
        </div>
      </div>
    </div>
  );
}
