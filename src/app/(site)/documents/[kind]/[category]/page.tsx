import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { getCategoryBySlug, itemsByCategoryId } from "@/data/catalogue";
import { CATALOGUE_KIND_SEGMENTS, CATALOGUE_KINDS, categorySlugsByKind } from "@/data/catalogue/categories";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { documentCategoryMetadata } from "@/lib/seo/metadata";
import { renderDocumentsCategory } from "@/views/documents-category";

// All 30 category hubs are prerendered. Unknown params are redirected by next.config.ts.
// `params` is read inside <Suspense> (Next 16: URL data needs a boundary even when generateStaticParams
// lists every value). generateMetadata still calls notFound() first, so an unknown value is a real 404.

export function generateStaticParams() {
  const slugs = categorySlugsByKind();
  return CATALOGUE_KINDS.flatMap((kind) => slugs[kind].map((category) => ({ kind: CATALOGUE_KIND_SEGMENTS[kind], category })));
}

function resolve(kindSegment: string, categorySlug: string) {
  const kind = CATALOGUE_KINDS.find((candidate) => CATALOGUE_KIND_SEGMENTS[candidate] === kindSegment);
  if (!kind) notFound();
  const category = getCategoryBySlug(kind, categorySlug);
  if (!category) notFound();
  return category;
}

export async function generateMetadata({ params }: PageProps<"/documents/[kind]/[category]">): Promise<Metadata> {
  const { kind, category } = await params;
  return documentCategoryMetadata(resolve(kind, category));
}

async function CategoryContent({ params }: Pick<PageProps<"/documents/[kind]/[category]">, "params">) {
  const { kind, category: slug } = await params;
  const category = resolve(kind, slug);
  return renderDocumentsCategory({ lang: DEFAULT_LOCALE, category, items: itemsByCategoryId()[category.id] ?? [] });
}

export default function DocumentsCategoryPage({ params }: PageProps<"/documents/[kind]/[category]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}