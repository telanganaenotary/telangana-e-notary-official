import Link from "next/link";
import { SearchButton } from "@/components/ui/search-button";
import type { HomeDictionary } from "@/lib/i18n/types";
import { H3 } from "./classes";
import { HomeIcon, SearchIcon } from "./home-icons";

// Document Finder card (docs/11 Amendment A2; Stitch "Services handled end-to-end" left rail). A
// plain GET form to /documents?q=..., where the catalogue search island reads `q` in the browser,
// so this card needs no JS. The label is visible (never placeholder-only); the input is 48 px with
// 16 px text (no iOS zoom). Below it, six shortcut chips into real category and checklist pages.
//
// Surface: glass-card-light with the 2 px crimson top edge (data-accent), a near-white frosted
// input, the shared <SearchButton>, and frosted glass chips in a 2 x 3 grid.

type Finder = HomeDictionary["finder"];

export function DocumentFinder({ finder }: { finder: Finder }) {
  return (
    <div data-accent="crimson" className="glass-card-light rounded-card p-6 sm:p-7 lg:p-8">
      <h3 id="home-finder" className={`${H3} text-brand-navy`}>
        {finder.heading}
      </h3>
      <p className="mt-2.5 max-w-[54ch] text-small leading-relaxed text-text-muted">{finder.body}</p>

      <form role="search" action={finder.action} method="get" aria-labelledby="home-finder" className="mt-6">
        <label htmlFor="home-finder-q" className="text-small font-semibold text-brand-navy">
          {finder.inputLabel}
        </label>
        <div className="mt-2 flex flex-col gap-2.5 min-[400px]:flex-row">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-5 -translate-y-1/2 text-text-muted" />
            <input
              id="home-finder-q"
              type="search"
              name={finder.queryParam}
              placeholder={finder.placeholder}
              autoComplete="off"
              enterKeyHint="search"
              className="block min-h-12 w-full rounded-control border border-border-control bg-white/90 pr-3 pl-11 text-body text-text shadow-[inset_0_1px_2px_rgb(15_41_66/0.06)] placeholder:text-text-muted"
            />
          </div>
          <SearchButton>{finder.submitLabel}</SearchButton>
        </div>
      </form>

      <nav aria-labelledby="home-finder-shortcuts" className="mt-7 border-t border-navy-900/10 pt-6">
        <p id="home-finder-shortcuts" className="font-mono text-xs font-medium tracking-wider text-text-muted uppercase">
          {finder.shortcutsLabel}
        </p>
        <ul className="mt-4 grid auto-rows-fr grid-cols-2 gap-2 max-[359px]:grid-cols-1 min-[400px]:gap-2.5">
          {finder.shortcuts.map((item) => (
            <li key={item.href} className="flex">
              {/* Equal rows, a 20 px icon and balanced labels below 400 px, so no chip runs to three
                  lines from 360 px and the grid stays even (PAGE_PLAN-09 S2). */}
              <Link
                href={item.href}
                className="flex min-h-12 w-full items-center gap-2 rounded-control border border-navy-900/10 bg-white/80 px-2.5 py-2 text-small leading-tight font-semibold text-brand-navy no-underline shadow-[0_2px_8px_-2px_rgb(15_41_66/0.05)] backdrop-blur-sm transition-colors hover:border-brand-teal-dark/45 hover:bg-white max-[399px]:gap-1.5 max-[399px]:px-2"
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
