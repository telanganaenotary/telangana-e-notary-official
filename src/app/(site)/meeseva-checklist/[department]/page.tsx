import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { getDepartment, MEESEVA_DEPARTMENT_IDS } from "@/data/meeseva/departments";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { meesevaDepartmentMetadata } from "@/lib/seo/metadata";
import { renderMeeSevaDepartment } from "@/views/meeseva-department";

// The 9 departments are prerendered. Unknown ids are redirected by next.config.ts.
// `params` is read inside <Suspense> (Next 16: URL data needs a boundary even when generateStaticParams
// lists every value). generateMetadata still calls notFound() first, so an unknown value is a real 404.

export function generateStaticParams() {
  return MEESEVA_DEPARTMENT_IDS.map((department) => ({ department }));
}

function resolve(id: string) {
  const known = MEESEVA_DEPARTMENT_IDS.find((candidate) => candidate === id);
  const department = known ? getDepartment(known) : undefined;
  if (!department) notFound();
  return department;
}

export async function generateMetadata({ params }: PageProps<"/meeseva-checklist/[department]">): Promise<Metadata> {
  return meesevaDepartmentMetadata(resolve((await params).department));
}

async function DepartmentContent({ params }: Pick<PageProps<"/meeseva-checklist/[department]">, "params">) {
  return renderMeeSevaDepartment({ lang: DEFAULT_LOCALE, department: resolve((await params).department) });
}

export default function MeeSevaDepartmentPage({ params }: PageProps<"/meeseva-checklist/[department]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DepartmentContent params={params} />
    </Suspense>
  );
}