"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ItemRow } from "@/components/catalogue/item-row";
import { Field, TextInput } from "@/components/ui/field";
import type { CatalogueItem, CatalogueKind } from "@/data/catalogue/types";
import { track } from "@/lib/analytics/track";
import { buildIndex, search, type CatalogueSearchIndex } from "@/lib/catalogue/search";
import { fillTemplate } from "@/lib/forms/helpers";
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

type LoadState = { status: "idle" } | { status: "loading" } | { status: "ready"; index: CatalogueSearchIndex } | { status: "failed" };

interface CatalogueSearchProps {
  /** Search one kind (the kind index pages), or every kind when omitted (the /documents hub). */
  kind?: CatalogueKind;
  hub: DocumentsDictionary["hub"];
  category: DocumentsDictionary["category"];
}

export function CatalogueSearch({ kind, hub, category }: CatalogueSearchProps) {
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
    Promise.all(kinds.map(loadKind)).then(
      (lists) => setLoad({ status: "ready", index: buildIndex(lists.flat()) }),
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
    () => (load.status === "ready" && searching ? search(load.index, settled) : []),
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
          {(control) => (
            <TextInput
              {...control}
              type="search"
              name="q"
              value={query}
              autoComplete="off"
              enterKeyHint="search"
              onFocus={ensureLoaded}
              onChange={(event) => {
                ensureLoaded();
                setTyped(event.target.value);
              }}
            />
          )}
        </Field>
      </form>

      <p aria-live="polite" className="mt-3 min-h-6 font-semibold text-text-secondary">
        {status}
      </p>

      {shown.length > 0 ? (
        <>
          <ul className="mt-2 flex flex-col gap-3">
            {shown.map((item) => (
              <ItemRow key={item.id} item={item} dict={category} />
            ))}
          </ul>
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
