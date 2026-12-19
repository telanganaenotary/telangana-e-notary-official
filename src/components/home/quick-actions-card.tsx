import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { HomeDictionary } from "@/lib/i18n/types";

// Hero Quick actions card (docs/11 §6 item 00): white elevated sheet with the folded corner (SD-6)
// and ruled-ledger rows (SD-8). A labelled <nav> landmark. Every row is one link, at least 48 px
// tall, with the global 3 px focus ring. The serial numerals are decorative.
// Colours: teal-700 on white 5.47:1, text-muted on white 7.58:1 (docs/02 §1.2).

type QuickActions = HomeDictionary["hero"]["quickActions"];

export function QuickActionsCard({ quickActions, className }: { quickActions: QuickActions; className?: string }) {
  return (
    <nav
      aria-labelledby="home-quick-actions"
      className={["card-fold rounded-card border border-border-subtle bg-white px-5 pt-5 pb-3 shadow-card", className].filter(Boolean).join(" ")}
    >
      <h2 id="home-quick-actions" className="text-h3 font-bold text-text">
        {quickActions.heading}
      </h2>
      <ul className="mt-2 flex flex-col">
        {quickActions.items.map((item, index) => (
          <li key={item.href} className="border-t border-border-subtle first:border-t-0">
            <Link
              href={item.href}
              className="qa-row flex min-h-12 items-center gap-3 rounded-control py-1 font-semibold text-teal-700 underline-offset-4 hover:underline"
            >
              <span aria-hidden="true" className="font-display text-small font-bold tabular-nums text-text-muted">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="flex-1">{item.label}</span>
              <ArrowRightIcon className="qa-arrow size-5 shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
