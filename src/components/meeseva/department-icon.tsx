import type { ReactNode } from "react";
import { HomeIcon } from "@/components/home/home-icons";
import { DuoIcon } from "@/components/ui/duo-icon";
import type { MeeSevaDepartmentId } from "@/data/meeseva/departments";
import type { HomeIconName } from "@/lib/i18n/types";

// One dual-tone glyph per MeeSeva department (docs/11 A2 §4, PAGE_PLAN-10). Five reuse the home
// glyphs (the home MeeSeva hub shows the same ones); the other four are drawn here on the same
// 32-unit grid. Generic pictograms only: no emblem, badge, seal or government building.
// Decorative: always next to the department title.

const HOME_GLYPH: Partial<Record<MeeSevaDepartmentId, HomeIconName>> = {
  revenue: "land-records",
  "civil-supplies": "ration",
  "municipal-administration": "municipal",
  "registration-stamps": "registration",
  "education-employment": "education",
};

const OWN_GLYPH: Partial<Record<MeeSevaDepartmentId, ReactNode>> = {
  // Ballot box with a folded slip.
  election: (
    <>
      <rect className="duo-b" x="7" y="15" width="21" height="12" rx="2.5" />
      <path className="duo-l" d="M5 14.5h22v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z" />
      <path className="duo-l" d="M11.5 19.5h9" />
      <path className="duo-a" d="M12 14.5V5.5h8v9M14.5 9h3" />
    </>
  ),
  // Light bulb beside a water drop.
  utilities: (
    <>
      <circle className="duo-b" cx="14" cy="13" r="8" />
      <path className="duo-l" d="M9 23.5h6M9.75 26.5h4.5M12 19.75a7 7 0 1 1 4.5 0V22H7.5v-2.25" />
      <path className="duo-a" d="M24.5 15.5s3.5 4 3.5 6.5a3.5 3.5 0 0 1-7 0c0-2.5 3.5-6.5 3.5-6.5Z" />
    </>
  ),
  // Shield with a tick: a verification request.
  police: (
    <>
      <path className="duo-b" d="M17 7.5 26 11v6c0 5.5-3.8 9.3-9 11.5Z" />
      <path className="duo-l" d="M16 3.5 26 7v8c0 6.4-4.2 11.1-10 13.5C10.2 26.1 6 21.4 6 15V7Z" />
      <path className="duo-a" d="m11.5 15.5 3 3 6-6" />
    </>
  ),
  // Briefcase with a gear: labour, industry and other services.
  "labour-industries-other": (
    <>
      <rect className="duo-b" x="7" y="12" width="21" height="14" rx="2.5" />
      <path className="duo-l" d="M6.5 10h19a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-19a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2ZM12 10V7.5A1.5 1.5 0 0 1 13.5 6h5A1.5 1.5 0 0 1 20 7.5V10" />
      <circle className="duo-a" cx="16" cy="18" r="2.75" />
      <path className="duo-a" d="M16 13.5v1.75M16 20.75v1.75M11.5 18h1.75M18.75 18h1.75" />
    </>
  ),
};

export function DepartmentIcon({ id, className = "size-7" }: { id: MeeSevaDepartmentId; className?: string }) {
  const home = HOME_GLYPH[id];
  if (home) return <HomeIcon name={home} className={className} />;
  return (
    <DuoIcon name={`meeseva-${id}`} className={className}>
      {OWN_GLYPH[id]}
    </DuoIcon>
  );
}
