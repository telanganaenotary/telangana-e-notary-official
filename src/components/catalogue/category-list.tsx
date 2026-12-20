import Link from "next/link";
import { ALL_CATALOGUE_ITEMS } from "@/data/catalogue";
import { CATALOGUE_CATEGORIES, CATALOGUE_KIND_SEGMENTS } from "@/data/catalogue/categories";
import type { CatalogueKind } from "@/data/catalogue/types";
import { fillTemplate } from "@/lib/forms/helpers";
import type { DocumentsDictionary } from "@/lib/i18n/types";

// CategoryList (docs/02 4.4). The categories of one kind as links to their hubs, each with its title
// count. Server Component: it reads the static catalogue, so do not import it from a Client Component.
// Like ServiceCard, the whole card is one link (the title link is stretched over the card).

interface CategoryListProps {
  kind: CatalogueKind;
  dict: DocumentsDictionary["category"];
  className?: string;
}

export function CategoryList({ kind, dict, className }: CategoryListProps) {
  const categories = CATALOGUE_CATEGORIES.filter((c) => c.kind === kind).toSorted((a, b) => a.order - b.order);
  const counts = new Map<string, number>();
  for (const item of ALL_CATALOGUE_ITEMS) {
    if (item.kind === kind) counts.set(item.categoryId, (counts.get(item.categoryId) ?? 0) + 1);
  }

  return (
    <ul className={["grid gap-4 sm:grid-cols-2", className].filter(Boolean).join(" ")}>
      {categories.map((category) => (
        <li
          key={category.id}
          className="relative flex flex-col gap-2 rounded-card border border-border-subtle bg-white p-5 shadow-card focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus hover:border-border-control"
        >
          <h3 className="text-h3 font-semibold text-text">
            <Link
              href={`/documents/${CATALOGUE_KIND_SEGMENTS[kind]}/${category.slug}`}
              className="no-underline after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:outline-none"
            >
              {category.title}
            </Link>
          </h3>
          <p className="text-small font-semibold text-text-muted">
            {fillTemplate(dict.itemCountTemplate, { count: counts.get(category.id) ?? 0 })}
          </p>
        </li>
      ))}
    </ul>
  );
}
