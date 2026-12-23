import Link from "next/link";
import type { HomeDictionary } from "@/lib/i18n/types";
import { H3 } from "./classes";
import { HomeIcon, SearchIcon } from "./home-icons";

// Document Finder card (docs/11 Amendment A2, section 2 left column). A plain GET form to
// /documents?q=..., where the catalogue search reads `q` in the browser, so it needs no JS here.
// The label is visible (never placeholder-only); the input is 48 px with 16 px text (no iOS zoom).
// Below it, six shortcut links into real category and checklist pages.

type Finder = HomeDictionary["finder"];

export function DocumentFinder({ finder }: { finder: Finder }) {
  return (
    <div className="rounded-2xl border border-navy-900/10 bg-white p-5 shadow-card sm:p-6">
      <h3 id="home-finder" className={`${H3} text-navy-900`}>
        {finder.heading}
      </h3>
      <p className="mt-1.5 text-small text-text-secondary">{finder.body}</p>

      <form role="search" action={finder.action} method="get" aria-labelledby="home-finder" className="mt-4">
        <label htmlFor="home-finder-q" className="text-small font-semibold text-navy-900">
          {finder.inputLabel}
        </label>
        <div className="mt-1.5 flex flex-col gap-2 min-[400px]:flex-row">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-text-muted" />
            <input
              id="home-finder-q"
              type="search"
              name={finder.queryParam}
              placeholder={finder.placeholder}
              autoComplete="off"
              enterKeyHint="search"
              className="block min-h-12 w-full rounded-xl border border-border-control bg-white pr-3 pl-11 text-body text-text placeholder:text-text-muted"
            />
          </div>
          <button type="submit" className="inline-flex min-h-12 min-w-11 shrink-0 items-center justify-center rounded-xl bg-teal-700 px-4 font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-800">
            {finder.submitLabel}
          </button>
        </div>
      </form>

      <nav aria-labelledby="home-finder-shortcuts" className="mt-5 border-t border-border-subtle pt-4">
        <p id="home-finder-shortcuts" className="text-xs font-semibold tracking-widest text-text-muted uppercase">
          {finder.shortcutsLabel}
        </p>
        <ul className="mt-3 grid grid-cols-2 gap-2 max-lg:auto-rows-fr max-[359px]:grid-cols-1">
          {finder.shortcuts.map((item) => (
            <li key={item.href} className="flex">
              {/* Equal rows, a 20 px icon and balanced labels below 400 px, so no chip runs to three
                  lines from 360 px and the grid stays even (PAGE_PLAN-09 S2). */}
              <Link
                href={item.href}
                className="flex min-h-12 w-full items-center gap-2 rounded-xl border border-navy-900/10 bg-surface-alt px-2.5 py-2 text-small leading-tight font-semibold text-navy-900 no-underline transition-colors hover:border-teal-700/40 hover:bg-teal-50 max-[399px]:gap-1.5 max-[399px]:px-2"
              >
                <HomeIcon name={item.icon} className="size-6 max-[399px]:size-5" />
                <span className="min-w-0 text-balance">{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
