"use client";

import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Field, TextInput } from "@/components/ui/field";
import type { CatalogueItem, CatalogueKind } from "@/data/catalogue/types";
import { track } from "@/lib/analytics/track";
import type { CatalogueSearchIndex } from "@/lib/catalogue/search";
import { fillTemplate } from "@/lib/i18n/fill-template";
import type { DocumentsDictionary } from "@/lib/i18n/types";

// CatalogueSearch (docs/02 A5). A labelled search box over the catalogue titles.
// - The titles are NOT in the page bundle: each kind's data file is loaded with a dynamic import() on
//   the first focus or keystroke (or on mount when the URL already carries `?q=`).
// - Typing is debounced by 150 ms. The result count is announced through an aria-live region.
// - `?q=` is read in the browser only, so the page itself stays static. Nothing is written back to the URL.
// - Analytics: one `catalogue_search { kind }` per kind per visit, never the search term (docs/04 A10.2).
//   With `kind` set, that is the kind searched. On the all-kinds hub it is the kind of the first result.

export const SEARCH_DEBOUNCE_MS = 150;
export const MIN_QUERY_LENGTH = 2;
export const MAX_RESULTS = 50;

const LOADERS: Record<CatalogueKind, () => Promise<readonly CatalogueItem[]>> = {
  affidavit: () => import("@/data/catalogue/affidavits").then((m) => m.AFFIDAVIT_ITEMS),
  deed: () => import("@/data/catalogue/deeds").then((m) => m.DEED_ITEMS),
  agreement: () => import("@/data/catalogue/agreements").then((m) => m.AGREEMENT_ITEMS),
  nri: () => import("@/data/catalogue/nri").then((m) => m.NRI_ITEMS),
};
const ALL_KINDS: readonly CatalogueKind[] = ["affidavit", "deed", "agreement", "nri"];

// The result list loads with the first search, not with the page.
const SearchResults = lazy(() => import("@/components/catalogue/search-results"));

// One load per kind for the whole visit, shared by every instance.
const loading = new Map<CatalogueKind, Promise<readonly CatalogueItem[]>>();
function loadKind(kind: CatalogueKind): Promise<readonly CatalogueItem[]> {
  let pending = loading.get(kind);
  if (!pending) {
    pending = LOADERS[kind]();
    pending.catch(() => loading.delete(kind)); // allow a retry after a failed load
    loading.set(kind, pending);
  }
  return pending;
}

// `?q=` from the address bar. The server snapshot is "" so the first render matches the static HTML.
const noSubscribe = () => () => undefined;
const readQuery = () => new URLSearchParams(window.location.search).get("q") ?? "";

// The matcher is loaded together with the titles on first focus, so it is not in the page's initial JS.
type SearchFn = typeof import("@/lib/catalogue/search").search;
type LoadState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; index: CatalogueSearchIndex; run: SearchFn }
  | { status: "failed" };

interface CatalogueSearchProps {
  /** Search one kind (the kind index pages), or every kind when omitted (the /documents hub). */
  kind?: CatalogueKind;
  hub: DocumentsDictionary["hub"];
  category: DocumentsDictionary["category"];
  /** "command": the larger command-bar input with a search glyph, used in page heroes (PAGE_PLAN-10). */
  variant?: "default" | "command";
}

/** Decorative magnifier for the command-bar input (inline, so no icon module joins this island). */
function Magnifier() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-text-muted">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export function CatalogueSearch({ kind, hub, category, variant = "default" }: CatalogueSearchProps) {
  const command = variant === "command";
  const initialQuery = useSyncExternalStore(noSubscribe, readQuery, () => "");
  const [typed, setTyped] = useState<string | null>(null);
  const query = typed ?? initialQuery;
  const [settled, setSettled] = useState("");
  const [load, setLoad] = useState<LoadState>({ status: "idle" });
  const started = useRef(false);
  const tracked = useRef(new Set<CatalogueKind>());

  const kinds = useMemo(() => (kind ? [kind] : ALL_KINDS), [kind]);

  function ensureLoaded() {
    if (started.current) return;
    started.current = true;
    setLoad({ status: "loading" });
    Promise.all([Promise.all(kinds.map(loadKind)), import("@/lib/catalogue/search")]).then(
      ([lists, matcher]) => setLoad({ status: "ready", index: matcher.buildIndex(lists.flat()), run: matcher.search }),
      () => {
        started.current = false;
        setLoad({ status: "failed" });
      },
    );
  }

  // A shared link with ?q= needs the data straight away.
  useEffect(() => {
    if (initialQuery.trim().length >= MIN_QUERY_LENGTH) ensureLoaded();
    // ensureLoaded is stable in effect: it only touches refs and state setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  // Debounce: the results follow the text 150 ms after the last keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setSettled(query), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const searching = settled.trim().length >= MIN_QUERY_LENGTH;
  const results = useMemo(
    () => (load.status === "ready" && searching ? load.run(load.index, settled) : []),
    [load, searching, settled],
  );

  const firstKind = results[0]?.kind;
  useEffect(() => {
    const searched = kind ?? firstKind;
    if (!searched || tracked.current.has(searched)) return;
    tracked.current.add(searched);
    track("catalogue_search", { kind: searched });
  }, [kind, firstKind]);

  let status = "";
  if (searching) {
    if (load.status === "failed") status = hub.loadFailed;
    else if (load.status !== "ready") status = hub.loading;
    else if (results.length === 0) status = hub.noResults;
    else status = fillTemplate(hub.resultsCountTemplate, { count: results.length });
  }
  const shown = results.slice(0, MAX_RESULTS);

  return (
    <div>
      <form role="search" onSubmit={(event) => event.preventDefault()}>
        <Field id="catalogue-search" label={hub.searchLabel} hint={hub.searchHint}>
          {(control) => {
            const input = (
              <TextInput
                {...control}
                type="search"
                name="q"
                value={query}
                autoComplete="off"
                enterKeyHint="search"
                className={command ? "min-h-14! rounded-xl! pr-4! pl-12! shadow-sm" : undefined}
                onFocus={ensureLoaded}
                onChange={(event) => {
                  ensureLoaded();
                  setTyped(event.target.value);
                }}
              />
            );
            return command ? (
              <div className="relative">
                <Magnifier />
                {input}
              </div>
            ) : (
              input
            );
          }}
        </Field>
      </form>

      <p aria-live="polite" className="mt-3 min-h-6 font-semibold text-text-secondary">
        {status}
      </p>

      {shown.length > 0 ? (
        <>
          <Suspense fallback={null}>
            <SearchResults items={shown} dict={category} />
          </Suspense>
          {results.length > shown.length ? (
            <p className="mt-3 text-text-muted">
              {fillTemplate(hub.moreResultsTemplate, { shown: shown.length, count: results.length })}
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
