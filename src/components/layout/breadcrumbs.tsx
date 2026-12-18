import Link from "next/link";
import type { NavLink } from "@/lib/i18n/types";

// Breadcrumbs (docs/02 §4): <nav aria-label> + ordered list. The last item is the current page:
// plain text with aria-current="page" (its href is ignored). The label comes from a dictionary.

interface BreadcrumbsProps {
  label: string;
  items: readonly NavLink[];
  className?: string;
}

export function Breadcrumbs({ label, items, className }: BreadcrumbsProps) {
  if (items.length === 0) return null;
  const lastIndex = items.length - 1;
  return (
    <nav aria-label={label} className={className}>
      <ol className="flex flex-wrap items-center gap-x-2 text-small text-text-secondary">
        {items.map((item, index) => (
          <li key={`${index}-${item.href}`} className="flex items-center gap-x-2">
            {index === lastIndex ? (
              <span aria-current="page" className="font-semibold text-text">
                {item.label}
              </span>
            ) : (
              <>
                <Link href={item.href} className="inline-flex min-h-6 items-center text-teal-700 underline underline-offset-2">
                  {item.label}
                </Link>
                <span aria-hidden="true">/</span>
              </>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
