import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ArrowRightIcon, CheckIcon } from "@/components/ui/icons";
import { HOME_PHOTOS } from "@/data/home-media";
import type { HomeDictionary, MeeSevaDictionary } from "@/lib/i18n/types";
import { ARROW_LINK, ARROW_NUDGE, EYEBROW, H3, ICON_TILE } from "./classes";
import { FormatLibraryScene } from "./editorial-scenes";
import { HomeIcon } from "./home-icons";
import { MediaFrame } from "./media-frame";
import { SealRule } from "./seal-rule";

// Document library and MeeSeva hub, section 5 (docs/11 Amendment A2): a 7/5 magazine split.
// Left: the static format-library scene (the only home scene without motion), then the four
// catalogue kinds as linked panels (label and a short
// detail; the home page shows no counts, owner decision 2026-12-23). Right: the MeeSeva guidance card
// with a mini diagram of the checklist answers (decorative mock-up, aria-hidden, using the real
// checklist labels), links to four departments and a full-width call to action.

export interface LibraryKindLink {
  href: string;
  icon: HomeDictionary["library"]["kinds"][number]["icon"];
  label: string;
  detail: string;
}

interface LibraryHubProps {
  library: HomeDictionary["library"];
  kinds: readonly LibraryKindLink[];
  meesevaHub: HomeDictionary["meesevaHub"];
  checklist: MeeSevaDictionary["checklist"];
}

/** Round arrow badge at the end of a linked tile; fills teal when the tile is hovered. */
function TileArrow() {
  return (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-700/15 transition-colors ring-inset group-hover:bg-teal-700 group-hover:text-white"
    >
      <ArrowRightIcon className={ARROW_NUDGE} />
    </span>
  );
}

function ChecklistDemo({ demo, checklist }: { demo: HomeDictionary["meesevaHub"]["demo"]; checklist: MeeSevaDictionary["checklist"] }) {
  return (
    <div aria-hidden="true" className="mt-6">
      <p className={`${EYEBROW} text-text-muted`}>{demo.caption}</p>
      <div className="mt-3 overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-card">
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-4 py-3">
          <span className="flex items-center gap-2.5">
            <span className={`${ICON_TILE} size-8 rounded-lg`}>
              <HomeIcon name="handling" className="size-5" />
            </span>
            <span className="text-small font-semibold text-navy-900">{checklist.heading}</span>
          </span>
          {/* One segment per answer: teal for "I have it", navy for "Need help". */}
          <span className="flex gap-1">
            {demo.items.map((item) => (
              <span key={item.label} className={`h-1.5 w-7 rounded-full ${item.answer === "have" ? "bg-teal-700" : "bg-navy-900"}`} />
            ))}
          </span>
        </div>
        <ul className="px-4">
          {demo.items.map((item) => {
            const have = item.answer === "have";
            return (
              <li key={item.label} className="flex flex-col gap-2 border-b border-border-subtle py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-small font-semibold text-navy-900">{item.label}</span>
                <span className="flex shrink-0 gap-1.5">
                  <span className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${have ? "bg-teal-700 text-white" : "border border-navy-900/15 text-navy-900"}`}>
                    {have ? <CheckIcon className="size-3.5" /> : null}
                    {checklist.have}
                  </span>
                  <span className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${have ? "border border-navy-900/15 text-navy-900" : "bg-navy-900 text-white"}`}>
                    {checklist.needHelp}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
        {/* The "Need help" answer leads to a call back: the navy strip continues the navy button. */}
        <div className="duo-on-dark flex items-center gap-2.5 bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white">
          <HomeIcon name="callback" className="size-5" />
          {demo.helpNote}
        </div>
      </div>
    </div>
  );
}

export function LibraryHub({ library, kinds, meesevaHub, checklist }: LibraryHubProps) {
  return (
    <section aria-labelledby="home-library" className="home-cv home-cv-library py-16 md:py-24">
      <Container className="grid gap-6 lg:grid-cols-12">
        <div className="reveal flex flex-col overflow-hidden rounded-3xl border border-navy-900/10 bg-white shadow-card lg:col-span-7">
          <div className="p-3 sm:p-4">
            <MediaFrame photo={HOME_PHOTOS.documentDispatch} alt={library.photoAlt} className="aspect-[21/9] rounded-2xl">
              <FormatLibraryScene labels={kinds.map((kind) => kind.label)} />
            </MediaFrame>
          </div>
          <div className="flex flex-1 flex-col px-6 pt-4 pb-8 sm:px-8">
            <SealRule className="mb-3" />
            <h2 id="home-library" className={`${H3} text-navy-900`}>
              {library.heading}
            </h2>
            <p className="mt-2 max-w-prose text-text-secondary">{library.body}</p>
            {/* One column below md (PAGE_PLAN-09 L1: two columns at 480–767 px left the detail 43 px
                wide). Below md the detail runs under the label and the arrow (full tile width),
                the arrow sits beside the label; from md the arrow is centred as before (L3). */}
            <ul className="mt-6 grid gap-3 md:grid-cols-2">
              {kinds.map((kind) => (
                <li key={kind.href} className="flex">
                  <Link
                    href={kind.href}
                    className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] content-center items-center gap-x-3.5 rounded-2xl border border-navy-900/10 bg-surface-alt p-4 no-underline transition-[background-color,border-color,box-shadow,translate] duration-200 hover:border-teal-700/40 hover:bg-white hover:shadow-card motion-safe:hover:-translate-y-0.5"
                  >
                    <span className={`${ICON_TILE} size-12 [grid-area:1/1/3/2]`}>
                      <HomeIcon name={kind.icon} className="size-7" />
                    </span>
                    {/* Explicit grid areas: `row-span-*` resets `row-start-*` in Tailwind, which scattered
                        the parts at md+. From md this matches the original flex tile exactly. */}
                    <span className="font-semibold text-navy-900 [grid-area:1/2/2/3]">{kind.label}</span>
                    <span className="mt-0.5 text-small text-text-muted [grid-area:2/2/3/4] md:[grid-area:2/2/3/3]">{kind.detail}</span>
                    <span className="[grid-area:1/3/2/4] md:[grid-area:1/3/3/4]">
                      <TileArrow />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-auto pt-6">
              <Link href={library.cta.href} className={ARROW_LINK}>
                {library.cta.label}
                <ArrowRightIcon className={ARROW_NUDGE} />
              </Link>
            </p>
          </div>
        </div>

        <div className="reveal relative isolate flex flex-col overflow-hidden rounded-3xl border border-navy-900/10 bg-linear-to-b from-teal-50 via-surface-alt to-surface-alt p-5 shadow-card sm:p-8 lg:col-span-5">
          {/* Decorative: a soft teal glow in the top corner. */}
          <span aria-hidden="true" className="pointer-events-none absolute -top-24 -right-20 -z-10 size-64 rounded-full bg-teal-brand/10 blur-3xl" />

          <SealRule className="mb-3" />
          <h2 id="home-meeseva" className={`${H3} text-navy-900`}>
            {meesevaHub.heading}
          </h2>
          <p className="mt-2 text-text-secondary">{meesevaHub.body}</p>

          <ChecklistDemo demo={meesevaHub.demo} checklist={checklist} />

          <nav aria-labelledby="home-meeseva-departments" className="mt-7">
            <p id="home-meeseva-departments" className={`${EYEBROW} text-text-muted`}>
              {meesevaHub.departmentsLabel}
            </p>
            <ul className="mt-3 grid gap-2.5 md:grid-cols-2">
              {meesevaHub.departments.map((dept) => (
                <li key={dept.id} className="flex">
                  <Link
                    href={`/meeseva-checklist/${dept.id}`}
                    className="group flex min-h-14 w-full items-center gap-3 rounded-xl border border-navy-900/10 bg-white px-3 py-2.5 text-small leading-tight font-semibold text-navy-900 no-underline transition-[border-color,box-shadow,translate] duration-200 hover:border-teal-700/40 hover:shadow-card motion-safe:hover:-translate-y-0.5"
                  >
                    <span className={`${ICON_TILE} size-10 rounded-lg transition-colors group-hover:bg-white`}>
                      <HomeIcon name={dept.icon} className="size-6" />
                    </span>
                    <span className="min-w-0 flex-1">{dept.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-auto pt-7">
            <Link
              href={meesevaHub.cta.href}
              className="group flex min-h-13 w-full items-center justify-between gap-3 rounded-2xl bg-navy-900 px-5 py-3.5 font-semibold text-white no-underline shadow-md shadow-navy-900/15 transition-colors hover:bg-navy-800 active:bg-navy-800"
            >
              {meesevaHub.cta.label}
              <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20 ring-inset">
                <ArrowRightIcon className={ARROW_NUDGE} />
              </span>
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
