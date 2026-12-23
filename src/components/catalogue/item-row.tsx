import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { CatalogueItem } from "@/data/catalogue/types";
import type { DocumentsDictionary } from "@/lib/i18n/types";

// ItemRow (docs/02 §4.4, docs/03 §6, PAGE_PLAN-10). One catalogue title as a paper card in a list.
// Render it inside a <ul>. The <li> carries `id = item.id`, so `/documents/<kind>/<category>#<id>`
// lands on it, and the targeted card is outlined in teal. The caveat from the source list is always
// visible, because it changes what the document is for. The request link carries the item to the
// service form (`?item=`), which reads it on the client; it is a button-styled link beside the title
// from sm and full width below. Server-safe: no hooks, so the client search can render it too.

export function requestHref(item: Pick<CatalogueItem, "id" | "serviceKey">): string {
  return `/services/${item.serviceKey}?item=${encodeURIComponent(item.id)}#request`;
}

interface ItemRowProps {
  item: CatalogueItem;
  dict: DocumentsDictionary["category"];
  /** h3 by default; h4 when the list sits under its own h3 group heading (the NRI page). */
  headingLevel?: 3 | 4;
  /**
   * For cards in a multi-column grid (the NRI page): the request link sits at the foot of the card
   * instead of beside the title, and the "Used by NRIs" badge is left out because every card on that
   * page is an NRI title.
   */
  stacked?: boolean;
}

export function ItemRow({ item, dict, headingLevel = 3, stacked = false }: ItemRowProps) {
  const Heading = headingLevel === 4 ? "h4" : "h3";
  return (
    <li
      id={item.id}
      className="flex flex-col scroll-mt-24 rounded-2xl border border-navy-900/10 bg-white p-4 shadow-sm transition-[border-color,box-shadow] duration-300 hover:border-teal-700/30 hover:shadow-card target:border-teal-700 target:bg-teal-50 target:ring-2 target:ring-teal-700/20 sm:p-5"
    >
      <div className={stacked ? "flex h-full flex-col items-start gap-4" : "flex h-full flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6"}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <Heading className="font-display text-lg leading-snug font-semibold text-navy-900">{item.title}</Heading>
            {item.nriRelevant && !stacked ? <Badge>{dict.nriBadge}</Badge> : null}
          </div>
          {item.caveat ? (
            <p className="mt-2 text-text-secondary">
              <span className="font-semibold text-text">{dict.caveatLabel}: </span>
              {item.caveat}
            </p>
          ) : null}
          {item.hints.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={dict.hintsHeading}>
              {item.hints.map((hint) => (
                <li key={hint} className="inline-flex items-center rounded-lg bg-surface-alt px-2 py-1 text-small text-text-secondary ring-1 ring-navy-900/8 ring-inset">
                  {dict.hints[hint]}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <Link
          href={requestHref(item)}
          className={`group mt-auto inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-teal-700/30 bg-white px-4 text-small font-semibold text-teal-700 no-underline transition-colors hover:border-teal-700 hover:bg-teal-700 hover:text-white ${stacked ? "" : "sm:mt-0"}`}
        >
          {dict.requestCta}
          <span className="sr-only">: {item.title}</span>
          <ArrowRightIcon className="size-4 transition-transform duration-300 motion-safe:group-hover:translate-x-1" />
        </Link>
      </div>
    </li>
  );
}
