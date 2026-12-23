import Link from "next/link";
import { HomeIcon } from "@/components/home/home-icons";
import { CATALOGUE_KINDS, CATALOGUE_KIND_SEGMENTS } from "@/data/catalogue/categories";
import type { CatalogueKind } from "@/data/catalogue/types";
import type { DocumentsDictionary, HomeIconName } from "@/lib/i18n/types";

// KindSwitcher (docs/02 §4.4 "kind tabs as links", PAGE_PLAN-10). The four catalogue kinds as pill
// links in the page hero. The current one is marked with aria-current="page" for assistive
// technology and a navy fill on screen. Server Component.

/** The same glyph per kind as the home library tiles. */
export const KIND_ICON: Readonly<Record<CatalogueKind, HomeIconName>> = {
  affidavit: "affidavit",
  deed: "deed",
  agreement: "agreement",
  nri: "globe",
};

interface KindSwitcherProps {
  current?: CatalogueKind;
  kinds: DocumentsDictionary["kinds"];
  label: string;
  className?: string;
}

export function KindSwitcher({ current, kinds, label, className }: KindSwitcherProps) {
  return (
    <nav aria-label={label} className={className}>
      <ul className="flex flex-wrap gap-2">
        {CATALOGUE_KINDS.map((kind) => {
          const active = kind === current;
          return (
            <li key={kind}>
              <Link
                href={`/documents/${CATALOGUE_KIND_SEGMENTS[kind]}`}
                aria-current={active ? "page" : undefined}
                className={[
                  "inline-flex min-h-11 items-center gap-2 rounded-full py-1.5 pr-4 pl-2 text-small font-semibold no-underline transition-colors",
                  active
                    ? "duo-on-dark bg-navy-900 text-white shadow-md shadow-navy-900/15"
                    : "bg-white text-navy-900 ring-1 ring-navy-900/12 ring-inset hover:bg-teal-50 hover:ring-teal-700/30",
                ].join(" ")}
              >
                <HomeIcon name={KIND_ICON[kind]} className="size-7" />
                {kinds[kind].tabLabel}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
