import Link from "next/link";
import { MEESEVA_DEPARTMENTS } from "@/data/meeseva/departments";
import { fillTemplate } from "@/lib/forms/helpers";
import type { MeeSevaDictionary } from "@/lib/i18n/types";

// DepartmentGrid (docs/02 4.5). The 9 MeeSeva departments as a list of cards. Each card is one link
// (the title link is stretched over the card), so the accessible name is the department title and
// the count and call to action are not extra tab stops. Server Component: reads the static directory.

interface DepartmentGridProps {
  dict: MeeSevaDictionary["index"];
  className?: string;
}

export function DepartmentGrid({ dict, className }: DepartmentGridProps) {
  const departments = MEESEVA_DEPARTMENTS.toSorted((a, b) => a.order - b.order);
  return (
    <ul className={["grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className].filter(Boolean).join(" ")}>
      {departments.map((department) => (
        <li
          key={department.id}
          className="relative flex flex-col gap-2 rounded-card border border-border-subtle bg-white p-5 shadow-card focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus hover:border-border-control"
        >
          <h3 className="text-h3 font-semibold text-text">
            <Link
              href={`/meeseva-checklist/${department.slug}`}
              className="no-underline after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:outline-none"
            >
              {department.title}
            </Link>
          </h3>
          <p className="text-small font-semibold text-text-muted">
            {fillTemplate(dict.serviceCountTemplate, { count: department.services.length })}
          </p>
          <p aria-hidden="true" className="mt-auto font-semibold text-teal-700">
            {dict.openChecklist}
          </p>
        </li>
      ))}
    </ul>
  );
}
