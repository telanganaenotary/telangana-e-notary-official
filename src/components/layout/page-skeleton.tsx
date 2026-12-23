import { getDictionary } from "@/lib/i18n/get-dictionary";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { Container } from "./container";

// PageSkeleton: the <Suspense> fallback of the dynamic routes (/services/[slug], /documents/[kind],
// /documents/[kind]/[category], /meeseva-checklist/[department]). These routes read `params`, which
// Next 16 treats as URL data that needs a boundary even when generateStaticParams lists every value
// (docs: optimizing-prefetching.md). The fallback is part of the static shell, so a client navigation
// shows the page frame at once while the content streams in. It has the shape of a PageHero (the
// ruled band, the seal rule, a title and two lead lines) and no motion, so it adds no animation
// and no layout shift when the real page replaces it. Server Component, no JS.

export function PageSkeleton() {
  const loading = getDictionary(DEFAULT_LOCALE).common.pageLoading;
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{loading}</span>
      <div aria-hidden="true" className="border-b border-navy-900/8 bg-surface-alt">
        <Container className="pt-5 pb-12 md:pt-7 md:pb-16 lg:pb-20">
          <div className="h-6 w-56 max-w-full rounded-md bg-navy-100/70" />
          <div className="mt-8 md:mt-10">
            <span className="block h-0.5 w-10 bg-seal" />
            <div className="mt-5 h-10 w-full max-w-md rounded-lg bg-navy-100/70 md:h-12" />
            <div className="mt-6 h-5 w-full max-w-xl rounded-md bg-navy-100/50" />
            <div className="mt-3 h-5 w-full max-w-lg rounded-md bg-navy-100/50" />
          </div>
        </Container>
      </div>
      <Container aria-hidden="true" className="grid gap-4 py-12 md:grid-cols-2 md:py-16 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 rounded-2xl border border-navy-900/10 bg-white shadow-sm" />
        ))}
      </Container>
    </div>
  );
}
