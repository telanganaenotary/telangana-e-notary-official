import { ItemRow } from "@/components/catalogue/item-row";
import type { CatalogueItem } from "@/data/catalogue/types";
import type { DocumentsDictionary } from "@/lib/i18n/types";

// The result list of CatalogueSearch, in its own module so it loads with the first search instead of
// with the page (docs/06 A6 route budget). Default export, because React.lazy needs one.

export default function SearchResults({ items, dict }: { items: readonly CatalogueItem[]; dict: DocumentsDictionary["category"] }) {
  return (
    <ul className="mt-2 flex flex-col gap-3">
      {items.map((item) => (
        <ItemRow key={item.id} item={item} dict={dict} />
      ))}
    </ul>
  );
}