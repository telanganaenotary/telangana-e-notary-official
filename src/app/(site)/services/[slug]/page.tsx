import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { getServiceContentRepository } from "@/lib/container";
import { SERVICE_KEYS } from "@/lib/domain/services/keys";
import { fillTemplate } from "@/lib/forms/helpers";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { serviceMetadata } from "@/lib/seo/metadata";
import { renderServiceDetail } from "@/views/service-detail";

// All 8 slugs are prerendered. Unknown slugs are redirected by next.config.ts (docs/06 4.1); the
// notFound() below is the second line of defence and runs before any content is read.
// `params` is read inside <Suspense> (Next 16: URL data needs a boundary even when generateStaticParams
// lists every value). generateMetadata still calls notFound() first, so an unknown value is a real 404.

export function generateStaticParams() {
  return SERVICE_KEYS.map((slug) => ({ slug }));
}

async function loadService(slug: string) {
  const key = SERVICE_KEYS.find((candidate) => candidate === slug);
  if (!key) notFound();
  const service = await getServiceContentRepository().getByKey(key);
  if (!service) notFound();
  return service;
}

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const service = await loadService((await params).slug);
  const { ui } = getDictionary(DEFAULT_LOCALE).servicesStatic;
  return serviceMetadata(service.key, {
    title: service.seo.title ?? fillTemplate(ui.meta.titleTemplate, { title: service.title }),
    description: service.seo.description ?? service.shortDescription,
  });
}

async function ServiceContent({ params }: Pick<PageProps<"/services/[slug]">, "params">) {
  const service = await loadService((await params).slug);
  return renderServiceDetail({ lang: DEFAULT_LOCALE, service });
}

export default function ServicePage({ params }: PageProps<"/services/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ServiceContent params={params} />
    </Suspense>
  );
}