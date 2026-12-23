import { ChevronDownIcon } from "@/components/ui/icons";
import type { NavLink } from "@/lib/i18n/types";
import { EYEBROW, SERIAL } from "./page-classes";

// OnThisPage (PAGE_PLAN-10 §2): in-page navigation for long pages, with plain #anchors and no JS.
//   - From lg: a sticky rail (place it in a left column) with SD-8 serials and a teal hairline that
//     marks the hovered or focused entry.
//   - Below lg: a native <details> disclosure, closed by default, so the page starts with content.
// Only one of the two is displayed at a time (the other is display:none), so assistive technology
// meets one navigation landmark. `idBase` keeps the label ids unique on the page.

interface OnThisPageProps {
  label: string;
  items: readonly NavLink[];
  idBase: string;
  /** Show 01, 02 … serials (decorative) beside each entry. */
  numbered?: boolean;
  /** Only the rail (lg) or only the disclosure (below lg); both by default. */
  only?: "rail" | "disclosure";
  /** Classes for the disclosure (below lg). */
  className?: string;
  /** Classes for the rail (lg), e.g. "sticky top-24". */
  railClassName?: string;
}

function Entries({ items, numbered, variant }: { items: readonly NavLink[]; numbered: boolean; variant: "rail" | "disclosure" }) {
  return (
    <ol className={variant === "rail" ? "mt-3 flex flex-col border-l border-border-subtle" : "mt-1 flex flex-col"}>
      {items.map((item, index) => (
        <li key={item.href} className={variant === "disclosure" ? "border-b border-border-subtle last:border-b-0" : undefined}>
          <a
            href={item.href}
            className={
              variant === "rail"
                ? "group -ml-px flex gap-3 border-l-2 border-transparent py-1.5 pr-2 pl-4 text-small leading-snug text-text-secondary no-underline transition-colors hover:border-teal-700 hover:text-navy-900 focus-visible:border-teal-700"
                : "flex min-h-11 items-center gap-3 py-2 text-text-secondary no-underline hover:text-navy-900"
            }
          >
            {numbered ? (
              <span aria-hidden="true" className={`${SERIAL} w-6 shrink-0 ${variant === "rail" ? "pt-px" : ""}`}>
                {String(index + 1).padStart(2, "0")}
              </span>
            ) : null}
            <span className="min-w-0">{item.label}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

export function OnThisPage({ label, items, idBase, numbered = true, only, className, railClassName }: OnThisPageProps) {
  if (items.length === 0) return null;
  const rail = only !== "disclosure";
  const disclosure = only !== "rail";
  return (
    <>
      {disclosure ? (
        <nav aria-labelledby={`${idBase}-toc-m`} className={["lg:hidden", className].filter(Boolean).join(" ")}>
          <details className="group rounded-2xl border border-navy-900/10 bg-white shadow-sm open:shadow-card">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 [&::-webkit-details-marker]:hidden">
              <span id={`${idBase}-toc-m`} className="font-semibold text-navy-900">
                {label}
              </span>
              <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-700/15 transition-transform duration-300 ring-inset group-open:rotate-180">
                <ChevronDownIcon className="size-4" />
              </span>
            </summary>
            <div className="px-4 pb-2">
              <Entries items={items} numbered={numbered} variant="disclosure" />
            </div>
          </details>
        </nav>
      ) : null}
      {rail ? (
        <nav aria-labelledby={`${idBase}-toc`} className={["hidden lg:block", railClassName].filter(Boolean).join(" ")}>
          <p id={`${idBase}-toc`} className={`${EYEBROW} text-text-muted`}>
            {label}
          </p>
          <Entries items={items} numbered={numbered} variant="rail" />
        </nav>
      ) : null}
    </>
  );
}
