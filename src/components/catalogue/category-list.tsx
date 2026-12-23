import Link from "next/link";
import { ARROW_NUDGE, CARD_INTERACTIVE, SERIAL, STRETCHED_LINK, TILE_ARROW } from "@/components/layout/page-classes";
import { ArrowRightIcon } from "@/components/ui/icons";
import { ALL_CATALOGUE_ITEMS } from "@/data/catalogue";
import { CATALOGUE_CATEGORIES, CATALOGUE_KIND_SEGMENTS } from "@/data/catalogue/categories";
import type { CatalogueKind } from "@/data/catalogue/types";
import { fillTemplate } from "@/lib/forms/helpers";
import type { DocumentsDictionary } from "@/lib/i18n/types";

// CategoryList (docs/02 §4.4, PAGE_PLAN-10). The categories of one kind as numbered paper cards,
// each with its title count and an arrow badge. Server Component: it reads the static catalogue, so
// do not import it from a Client Component. Like ServiceCard, the whole card is one link (the title
// link is stretched over the card), and the serial is decorative.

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
    <ul className={["reveal-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-3", className].filter(Boolean).join(" ")}>
      {categories.map((category, index) => (
        <li
          key={category.id}
          className={`relative group flex flex-col rounded-2xl border border-navy-900/10 bg-white p-5 shadow-sm sm:p-6 ${CARD_INTERACTIVE}`}
        >
          <span aria-hidden="true" className={SERIAL}>
            {String(index + 1).padStart(2, "0")}
          </span>
          <h3 className="mt-2 font-display text-xl leading-snug font-semibold text-navy-900">
            <Link href={`/documents/${CATALOGUE_KIND_SEGMENTS[kind]}/${category.slug}`} className={STRETCHED_LINK}>
              {category.title}
            </Link>
          </h3>
          <p className="mt-auto flex items-center justify-between gap-3 pt-5">
            <span className="text-small font-semibold text-text-muted">{fillTemplate(dict.itemCountTemplate, { count: counts.get(category.id) ?? 0 })}</span>
            <span aria-hidden="true" className={TILE_ARROW}>
              <ArrowRightIcon className={ARROW_NUDGE} />
            </span>
          </p>
        </li>
      ))}
    </ul>
  );
}
