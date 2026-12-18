// MeeSeva directory types (docs/03 section 7).

import type { MeeSevaDepartmentId } from "./departments";

export interface ChecklistItem {
  id: string; // globally unique: '<deptShort>-<service>-<item>'
  label: string;
  necessity: "usually" | "if_applicable";
  bringOriginal: boolean;
  identityDocument: boolean; // true: UI shows "Bring it to the office. Do not send it online."
}

export interface MeeSevaService {
  id: string;
  title: string;
  checklist: readonly ChecklistItem[];
  notes?: readonly string[];
}

export interface MeeSevaDepartment {
  id: MeeSevaDepartmentId;
  title: string;
  slug: string; // equals id
  intro: string;
  order: number;
  services: readonly MeeSevaService[];
}

/** Shown on every MeeSeva page: "Checklist last reviewed 14 Dec 2026". */
export const MEESEVA_REVIEWED_ON = "2026-12-14";
