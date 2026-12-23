import Link from "next/link";
import { ARROW_NUDGE, CARD_INTERACTIVE, ICON_TILE, SERIAL, STRETCHED_LINK, TILE_ARROW } from "@/components/layout/page-classes";
import { ArrowRightIcon } from "@/components/ui/icons";
import { MEESEVA_DEPARTMENTS } from "@/data/meeseva/departments";
import { fillTemplate } from "@/lib/forms/helpers";
import type { MeeSevaDictionary } from "@/lib/i18n/types";
import { DepartmentIcon } from "./department-icon";

// DepartmentGrid (docs/02 §4.5, PAGE_PLAN-10). The 9 MeeSeva departments as paper cards with their
// dual-tone glyph and an SD-8 serial. Each card is one link (the title link is stretched over the
// card), so the accessible name is the department title and the count and call to action are not
// extra tab stops. Server Component: reads the static directory.

interface DepartmentGridProps {
  dict: MeeSevaDictionary["index"];
  className?: string;
}

export function DepartmentGrid({ dict, className }: DepartmentGridProps) {
  const departments = MEESEVA_DEPARTMENTS.toSorted((a, b) => a.order - b.order);
  return (
    <ul className={["reveal-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-3", className].filter(Boolean).join(" ")}>
      {departments.map((department, index) => (
        <li key={department.id} className={`group relative flex flex-col rounded-2xl border border-navy-900/10 bg-white p-5 shadow-sm sm:p-6 ${CARD_INTERACTIVE}`}>
          <div className="flex items-start justify-between gap-3">
            <span className={`${ICON_TILE} size-12`}>
              <DepartmentIcon id={department.id} />
            </span>
            <span aria-hidden="true" className={SERIAL}>
              {String(index + 1).padStart(2, "0")}
            </span>
          </div>
          <h3 className="mt-4 font-display text-xl leading-snug font-semibold text-navy-900">
            <Link href={`/meeseva-checklist/${department.slug}`} className={STRETCHED_LINK}>
              {department.title}
            </Link>
          </h3>
          <p className="mt-1.5 text-small font-semibold text-text-muted">{fillTemplate(dict.serviceCountTemplate, { count: department.services.length })}</p>
          <p aria-hidden="true" className="mt-auto flex items-center justify-between gap-3 pt-5 font-semibold text-teal-700">
            {dict.openChecklist}
            <span className={TILE_ARROW}>
              <ArrowRightIcon className={ARROW_NUDGE} />
            </span>
          </p>
        </li>
      ))}
    </ul>
  );
}
