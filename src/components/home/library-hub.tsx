import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ArrowRightIcon, CheckIcon } from "@/components/ui/icons";
import { HOME_PHOTOS } from "@/data/home-media";
import type { HomeDictionary, MeeSevaDictionary } from "@/lib/i18n/types";
import { ARROW_LINK, ARROW_NUDGE, EYEBROW, H3, ICON_TILE } from "./classes";
import { DispatchScene } from "./editorial-scenes";
import { HomeIcon } from "./home-icons";
import { MediaFrame } from "./media-frame";
import { SealRule } from "./seal-rule";

// Document library and MeeSeva hub, section 5 (docs/11 Amendment A2): a 7/5 magazine split.
// Left: the dispatch media frame, then the four catalogue kinds as linked panels with their live
// title counts (computed by the view from the catalogue). Right: the MeeSeva card with a mini
// diagram of the checklist answers (decorative mock-up, aria-hidden, using the real checklist
// labels) and links to four departments.

export interface LibraryKindLink {
  href: string;
  count: number;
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

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

function ChecklistDemo({ demo, checklist }: { demo: HomeDictionary["meesevaHub"]["demo"]; checklist: MeeSevaDictionary["checklist"] }) {
  const total = demo.items.length;
  return (
    <div aria-hidden="true" className="relative mt-6">
      <p className={`${EYEBROW} text-text-muted`}>{demo.caption}</p>
      <div className="mt-3 rounded-2xl border border-navy-900/10 bg-white p-4 shadow-card">
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle pb-3">
          <span className="font-display text-small font-semibold text-navy-900">{checklist.heading}</span>
          <span className="text-xs font-semibold text-teal-700 tabular-nums">{fill(checklist.progress, { answered: total, total })}</span>
        </div>
        <ul className="mt-1">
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
      </div>
      {/* Connector from the "Need help" answer (right) down to the call-back note. */}
      <div className="flex items-start justify-end gap-2 pr-6 sm:pr-10">
        <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-navy-900 shadow-card ring-1 ring-navy-900/10">
          <HomeIcon name="callback" className="size-5" />
          {demo.helpNote}
        </span>
        <svg viewBox="0 0 24 36" fill="none" aria-hidden="true" focusable="false" className="h-9 w-6 shrink-0">
          <path d="M20 0V20c0 5-3 8-8 8H4" className="stroke-teal-700" strokeWidth={1.75} strokeDasharray="3 3" strokeLinecap="round" />
          <circle cx="20" cy="2" r="2.5" className="fill-seal" />
        </svg>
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
              <DispatchScene />
            </MediaFrame>
          </div>
          <div className="flex flex-1 flex-col px-6 pt-4 pb-8 sm:px-8">
            <SealRule className="mb-3" />
            <h2 id="home-library" className={`${H3} text-navy-900`}>
              {library.heading}
            </h2>
            <p className="mt-2 max-w-prose text-text-secondary">{library.body}</p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {kinds.map((kind) => (
                <li key={kind.href} className="flex">
                  <Link
                    href={kind.href}
                    className="group flex w-full items-start gap-3.5 rounded-2xl border border-navy-900/10 bg-surface-alt p-4 no-underline transition-colors hover:border-teal-700/40 hover:bg-teal-50"
                  >
                    <span className={`${ICON_TILE} size-11`}>
                      <HomeIcon name={kind.icon} className="size-7" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-display font-semibold text-navy-900">{kind.label}</span>
                        <ArrowRightIcon className={`${ARROW_NUDGE} text-teal-700`} />
                      </span>
                      <span className="text-small font-semibold text-teal-700 tabular-nums">{fill(library.countTemplate, { count: kind.count })}</span>
                      <span className="mt-0.5 text-small text-text-muted">{kind.detail}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-6">
              <Link href={library.cta.href} className={ARROW_LINK}>
                {library.cta.label}
                <ArrowRightIcon className={ARROW_NUDGE} />
              </Link>
            </p>
          </div>
        </div>

        <div className="reveal flex flex-col rounded-3xl border border-navy-900/10 bg-surface-alt p-5 sm:p-8 lg:col-span-5">
          <SealRule className="mb-3" />
          <h2 id="home-meeseva" className={`${H3} text-navy-900`}>
            {meesevaHub.heading}
          </h2>
          <p className="mt-2 text-text-secondary">{meesevaHub.body}</p>

          <ChecklistDemo demo={meesevaHub.demo} checklist={checklist} />

          <nav aria-labelledby="home-meeseva-departments" className="mt-6">
            <p id="home-meeseva-departments" className={`${EYEBROW} text-text-muted`}>
              {meesevaHub.departmentsLabel}
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-2">
              {meesevaHub.departments.map((dept) => (
                <li key={dept.id} className="flex">
                  <Link
                    href={`/meeseva-checklist/${dept.id}`}
                    className="flex min-h-12 w-full items-center gap-2 rounded-xl border border-navy-900/10 bg-white px-2.5 py-2 text-small leading-tight font-semibold text-navy-900 no-underline transition-colors hover:border-teal-700/40 hover:bg-teal-50"
                  >
                    <HomeIcon name={dept.icon} className="size-6" />
                    <span className="min-w-0">{dept.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-auto pt-7">
            <Link href={meesevaHub.cta.href} className={ARROW_LINK}>
              {meesevaHub.cta.label}
              <ArrowRightIcon className={ARROW_NUDGE} />
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
