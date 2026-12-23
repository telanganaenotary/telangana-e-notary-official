import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { CATALOGUE_KIND_SEGMENTS, CATALOGUE_KINDS } from "@/data/catalogue/categories";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { documentKindMetadata } from "@/lib/seo/metadata";
import { renderDocumentsKind } from "@/views/documents-kind";

// The 4 kind segments are prerendered. Unknown segments are redirected by next.config.ts.
// `params` is read inside <Suspense> (Next 16: URL data needs a boundary even when generateStaticParams
// lists every value). generateMetadata still calls notFound() first, so an unknown value is a real 404.

export function generateStaticParams() {
  return CATALOGUE_KINDS.map((kind) => ({ kind: CATALOGUE_KIND_SEGMENTS[kind] }));
}

function kindOf(segment: string) {
  const kind = CATALOGUE_KINDS.find((candidate) => CATALOGUE_KIND_SEGMENTS[candidate] === segment);
  if (!kind) notFound();
  return kind;
}

export async function generateMetadata({ params }: PageProps<"/documents/[kind]">): Promise<Metadata> {
  return documentKindMetadata(kindOf((await params).kind));
}

async function KindContent({ params }: Pick<PageProps<"/documents/[kind]">, "params">) {
  return renderDocumentsKind({ lang: DEFAULT_LOCALE, kind: kindOf((await params).kind) });
}

export default function DocumentsKindPage({ params }: PageProps<"/documents/[kind]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <KindContent params={params} />
    </Suspense>
  );
}