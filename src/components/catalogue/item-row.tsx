import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { CatalogueItem } from "@/data/catalogue/types";
import type { DocumentsDictionary } from "@/lib/i18n/types";

// ItemRow (docs/02 4.4, docs/03 A6). One catalogue title as a list item. Render it inside a <ul>.
// The <li> carries `id = item.id`, so `/documents/<kind>/<category>#<id>` lands on it. The caveat from
// the source list is always visible, because it changes what the document is for. The request link
// carries the item to the service form (`?item=`), which reads it on the client. Server-safe: no hooks,
// so the client search can render it too.

export function requestHref(item: Pick<CatalogueItem, "id" | "serviceKey">): string {
  return `/services/${item.serviceKey}?item=${encodeURIComponent(item.id)}#request`;
}

interface ItemRowProps {
  item: CatalogueItem;
  dict: DocumentsDictionary["category"];
}

export function ItemRow({ item, dict }: ItemRowProps) {
  return (
    <li id={item.id} className="scroll-mt-24 rounded-card border border-border-subtle bg-white p-4 target:border-teal-700 target:bg-teal-50">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-h3 font-semibold text-text">{item.title}</h3>
        {item.nriRelevant ? <Badge>{dict.nriBadge}</Badge> : null}
      </div>
      {item.caveat ? (
        <p className="mt-2 text-text-secondary">
          <span className="font-semibold">{dict.caveatLabel}: </span>
          {item.caveat}
        </p>
      ) : null}
      {item.hints.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-2" aria-label={dict.hintsHeading}>
          {item.hints.map((hint) => (
            <li key={hint}>
              <Badge>{dict.hints[hint]}</Badge>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-3">
        <Link
          href={requestHref(item)}
          className="inline-flex min-h-11 items-center font-semibold text-teal-700 underline underline-offset-2 hover:text-teal-800"
        >
          {dict.requestCta}
          <span className="sr-only">: {item.title}</span>
        </Link>
      </p>
    </li>
  );
}
