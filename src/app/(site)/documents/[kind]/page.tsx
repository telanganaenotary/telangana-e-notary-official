import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATALOGUE_KIND_SEGMENTS, CATALOGUE_KINDS } from "@/data/catalogue/categories";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { documentKindMetadata } from "@/lib/seo/metadata";
import { renderDocumentsKind } from "@/views/documents-kind";

// The 4 kind segments are prerendered. Unknown segments are redirected by next.config.ts.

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

export default async function DocumentsKindPage({ params }: PageProps<"/documents/[kind]">) {
  return renderDocumentsKind({ lang: DEFAULT_LOCALE, kind: kindOf((await params).kind) });
}