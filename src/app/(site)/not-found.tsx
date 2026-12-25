import Link from "next/link";
import { ARROW_NUDGE, TILE_ARROW } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { ArrowRightIcon } from "@/components/ui/icons";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";

// Site 404 inside the (site) layout, so it keeps the header and footer (PAGE_PLAN-10: the internal
// page hero, then the way-out links as arrow tiles). Unmatched URLs outside any route are handled by
// src/app/global-not-found.tsx.

export default function NotFound() {
  const { notFound } = getDictionary(DEFAULT_LOCALE).common;
  return (
    <PageHero breadcrumbLabel="" crumbs={[]} title={notFound.title} lead={notFound.body}>
      <ul className="grid max-w-3xl gap-3 sm:grid-cols-2 lg:max-w-none lg:grid-cols-4">
        {notFound.links.map((link) => (
          <li key={link.href} className="flex">
            <Link
              href={link.href}
              className="group flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-navy-900/10 bg-white px-4 py-3 font-semibold text-navy-900 no-underline shadow-sm transition-[border-color,box-shadow] duration-300 hover:border-teal-700/40 hover:shadow-md"
            >
              <span className="min-w-0">{link.label}</span>
              <span aria-hidden="true" className={TILE_ARROW}>
                <ArrowRightIcon className={ARROW_NUDGE} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </PageHero>
  );
}
