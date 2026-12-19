import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDepartment, MEESEVA_DEPARTMENT_IDS } from "@/data/meeseva/departments";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { meesevaDepartmentMetadata } from "@/lib/seo/metadata";
import { renderMeeSevaDepartment } from "@/views/meeseva-department";

// The 9 departments are prerendered. Unknown ids are redirected by next.config.ts.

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

export default async function MeeSevaDepartmentPage({ params }: PageProps<"/meeseva-checklist/[department]">) {
  return renderMeeSevaDepartment({ lang: DEFAULT_LOCALE, department: resolve((await params).department) });
}