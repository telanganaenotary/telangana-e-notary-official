import Link from "next/link";
import { ARROW_NUDGE, CARD_INTERACTIVE, SERIAL, STRETCHED_LINK, TILE_ARROW } from "@/components/layout/page-classes";
import { ArrowRightIcon } from "@/components/ui/icons";
import { CATALOGUE_CATEGORIES, CATALOGUE_KIND_SEGMENTS } from "@/data/catalogue/categories";
import type { CatalogueKind } from "@/data/catalogue/types";

// CategoryList (docs/02 §4.4, PAGE_PLAN-10). The categories of one kind as numbered paper cards,
// each with an arrow badge. No title counts are shown (owner decision 2026-12-23). Server Component:
// it reads the static catalogue, so do not import it from a Client Component. Like ServiceCard, the
// whole card is one link (the title link is stretched over the card), and the serial is decorative.

interface CategoryListProps {
  kind: CatalogueKind;
  className?: string;
}

export function CategoryList({ kind, className }: CategoryListProps) {
  const categories = CATALOGUE_CATEGORIES.filter((c) => c.kind === kind).toSorted((a, b) => a.order - b.order);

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
          <p aria-hidden="true" className="mt-auto flex items-center justify-end gap-3 pt-5">
            <span className={TILE_ARROW}>
              <ArrowRightIcon className={ARROW_NUDGE} />
            </span>
          </p>
        </li>
      ))}
    </ul>
  );
}
