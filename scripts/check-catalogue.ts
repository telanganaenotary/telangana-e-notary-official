// Catalogue, MeeSeva and stamp data checks (docs/03 sections 6-8). Run: npm run check:catalogue
import { describe, expect, it } from "vitest";

import { AFFIDAVIT_ITEMS } from "../src/data/catalogue/affidavits";
import { AGREEMENT_ITEMS } from "../src/data/catalogue/agreements";
import { CATALOGUE_CATEGORIES, CATALOGUE_KINDS } from "../src/data/catalogue/categories";
import { DEED_ITEMS } from "../src/data/catalogue/deeds";
import {
  ALL_CATALOGUE_ITEMS,
  CATALOGUE_ITEM_IDS,
  getCategoryBySlug,
  getItem,
  itemsByCategoryId,
  kindOfItem,
} from "../src/data/catalogue/index";
import { NRI_ITEMS } from "../src/data/catalogue/nri";
import type { CatalogueKind } from "../src/data/catalogue/types";
import { MEESEVA_DEPARTMENT_IDS, MEESEVA_DEPARTMENTS, getDepartment } from "../src/data/meeseva/departments";
import { DENOMINATIONS, DENOMINATION_IDS, stampValueInr } from "../src/data/stamp/denominations";
import { STAMP_CATEGORIES, STAMP_CATEGORY_IDS } from "../src/data/stamp/categories";
import { GENDERS, GENDER_IDS, RELATIONS, RELATION_IDS } from "../src/data/stamp/relations";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const KIND_PREFIX: Record<CatalogueKind, string> = { affidavit: "aff", deed: "deed", agreement: "agr", nri: "nri" };
// Mirrors the superlative rule in scripts/check-forbidden.mjs.
const BANNED =
  /\b(?:best|top|No\.\s?1|number one|expert|guaranteed|cheapest|official\s+(?:website|portal|partner|notary|stamp)|govt\.?\s+approved)\b|\b100\s?%/i;
// Same spec pattern as check-forbidden.mjs (Indian mobile numbers must never ship).
const MOBILE = /(?<![\d])(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/;

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const dupes = (xs: readonly string[]) => xs.filter((x, i) => xs.indexOf(x) !== i);

describe("catalogue categories", () => {
  it("has 30 categories split 14 / 5 / 10 / 1", () => {
    expect(CATALOGUE_CATEGORIES).toHaveLength(30);
    const count = (k: CatalogueKind) => CATALOGUE_CATEGORIES.filter((c) => c.kind === k).length;
    expect(count("affidavit")).toBe(14);
    expect(count("deed")).toBe(5);
    expect(count("agreement")).toBe(10);
    expect(count("nri")).toBe(1);
    expect(CATALOGUE_KINDS).toHaveLength(4);
  });

  it("has unique IDs and per-kind unique lowercase hyphenated slugs", () => {
    expect(dupes(CATALOGUE_CATEGORIES.map((c) => c.id))).toEqual([]);
    for (const kind of CATALOGUE_KINDS) {
      const slugs = CATALOGUE_CATEGORIES.filter((c) => c.kind === kind).map((c) => c.slug);
      expect(dupes(slugs)).toEqual([]);
    }
    for (const c of CATALOGUE_CATEGORIES) {
      expect(c.slug, c.id).toMatch(SLUG);
      expect(c.id.startsWith(`${KIND_PREFIX[c.kind]}-`), c.id).toBe(true);
    }
  });

  it("has a 40-80 word intro and non-empty content for every category", () => {
    const byCat = itemsByCategoryId();
    for (const c of CATALOGUE_CATEGORIES) {
      const n = words(c.intro);
      expect(n, `${c.id} intro has ${n} words`).toBeGreaterThanOrEqual(40);
      expect(n, `${c.id} intro has ${n} words`).toBeLessThanOrEqual(80);
      expect(c.title.length, c.id).toBeGreaterThan(0);
      expect(byCat[c.id]?.length ?? 0, `${c.id} is empty`).toBeGreaterThan(0);
    }
  });
});

describe("catalogue items", () => {
  it("meets the minimum counts", () => {
    expect(AFFIDAVIT_ITEMS.length).toBeGreaterThanOrEqual(300);
    expect(DEED_ITEMS.length + AGREEMENT_ITEMS.length).toBeGreaterThanOrEqual(150);
    expect(NRI_ITEMS).toHaveLength(20);
    expect(ALL_CATALOGUE_ITEMS).toHaveLength(
      AFFIDAVIT_ITEMS.length + DEED_ITEMS.length + AGREEMENT_ITEMS.length + NRI_ITEMS.length,
    );
  });

  it("has globally unique, well-formed permanent IDs with valid category references", () => {
    expect(dupes(ALL_CATALOGUE_ITEMS.map((i) => i.id))).toEqual([]);
    expect(CATALOGUE_ITEM_IDS.size).toBe(ALL_CATALOGUE_ITEMS.length);
    const cats = new Map(CATALOGUE_CATEGORIES.map((c) => [c.id, c]));
    for (const item of ALL_CATALOGUE_ITEMS) {
      const cat = cats.get(item.categoryId);
      expect(cat, `${item.id}: unknown category ${item.categoryId}`).toBeDefined();
      expect(cat?.kind, item.id).toBe(item.kind);
      expect(item.id, item.id).toMatch(SLUG);
      expect(item.id.startsWith(`${item.categoryId}-`), `${item.id} must start with ${item.categoryId}-`).toBe(true);
      expect(item.id.startsWith(`${KIND_PREFIX[item.kind]}-`), item.id).toBe(true);
      expect(item.title.trim().length, item.id).toBeGreaterThan(0);
    }
  });

  it("uses the right service key and flags per kind", () => {
    for (const i of AFFIDAVIT_ITEMS) expect(i.serviceKey, i.id).toBe("affidavit");
    for (const i of [...DEED_ITEMS, ...AGREEMENT_ITEMS, ...NRI_ITEMS]) expect(i.serviceKey, i.id).toBe("document-drafting");
    for (const i of NRI_ITEMS) expect(i.nriRelevant, i.id).toBe(true);
    for (const i of DEED_ITEMS) expect(i.kind).toBe("deed");
    for (const i of AGREEMENT_ITEMS) expect(i.kind).toBe("agreement");
  });

  it("keeps the Will and Codicil drafting-only caveat", () => {
    for (const title of ["Will", "Codicil"]) {
      const item = DEED_ITEMS.find((i) => i.title === title);
      expect(item, title).toBeDefined();
      expect(item?.caveat).toMatch(/no stamp duty/i);
      expect(item?.caveat).toMatch(/registration is optional/i);
      expect(item?.caveat).toMatch(/counsel review/i);
    }
  });

  it("exposes working lookup helpers", () => {
    const first = ALL_CATALOGUE_ITEMS[0];
    expect(first).toBeDefined();
    if (!first) return;
    expect(getItem(first.id)).toBe(first);
    expect(kindOfItem(first.id)).toBe(first.kind);
    expect(getItem("nope")).toBeUndefined();
    expect(kindOfItem("nope")).toBeUndefined();
    const cat = CATALOGUE_CATEGORIES[0];
    expect(cat && getCategoryBySlug(cat.kind, cat.slug)).toBe(cat);
    expect(getCategoryBySlug("deed", "identity-name-civil-status")).toBeUndefined();
  });

  it("contains no banned copy or phone numbers", () => {
    const texts = [
      ...CATALOGUE_CATEGORIES.flatMap((c) => [c.title, c.intro]),
      ...ALL_CATALOGUE_ITEMS.flatMap((i) => [i.title, i.caveat ?? "", ...i.aliases]),
    ];
    for (const t of texts) {
      expect(t, t).not.toMatch(BANNED);
      expect(t, t).not.toMatch(MOBILE);
    }
  });
});

describe("MeeSeva directory", () => {
  it("has all 9 departments in the declared order, slug equal to id", () => {
    expect(MEESEVA_DEPARTMENTS.map((d) => d.id)).toEqual([...MEESEVA_DEPARTMENT_IDS]);
    expect(MEESEVA_DEPARTMENTS).toHaveLength(9);
    for (const d of MEESEVA_DEPARTMENTS) {
      expect(d.slug).toBe(d.id);
      expect(d.title.length).toBeGreaterThan(0);
      expect(d.intro.length).toBeGreaterThan(0);
      expect(getDepartment(d.id)).toBe(d);
    }
    expect(MEESEVA_DEPARTMENTS.map((d) => d.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("has no empty services and globally unique service-scoped checklist IDs", () => {
    const ids: string[] = [];
    for (const d of MEESEVA_DEPARTMENTS) {
      expect(d.services.length, d.id).toBeGreaterThan(0);
      expect(dupes(d.services.map((s) => s.id)), d.id).toEqual([]);
      for (const s of d.services) {
        expect(s.title.length, s.id).toBeGreaterThan(0);
        expect(s.checklist.length, `${d.id}/${s.id} is empty`).toBeGreaterThan(0);
        for (const c of s.checklist) {
          ids.push(c.id);
          expect(c.id, c.id).toMatch(SLUG);
          expect(c.id.length, c.id).toBeLessThanOrEqual(80);
          expect(c.label.length, c.id).toBeGreaterThan(0);
        }
      }
    }
    expect(dupes(ids)).toEqual([]);
  });

  it("contains no banned copy or phone numbers", () => {
    for (const d of MEESEVA_DEPARTMENTS) {
      const texts = [d.title, d.intro, ...d.services.flatMap((s) => [s.title, ...(s.notes ?? []), ...s.checklist.map((c) => c.label)])];
      for (const t of texts) {
        expect(t, t).not.toMatch(BANNED);
        expect(t, t).not.toMatch(MOBILE);
      }
    }
  });
});

describe("stamp data", () => {
  it("has unique IDs that match the exported tuples", () => {
    expect(dupes(STAMP_CATEGORIES.map((c) => c.id))).toEqual([]);
    expect(STAMP_CATEGORIES.map((c) => c.id)).toEqual([...STAMP_CATEGORY_IDS]);
    expect(dupes(DENOMINATIONS.map((d) => d.id))).toEqual([]);
    expect(DENOMINATIONS.map((d) => d.id)).toEqual([...DENOMINATION_IDS]);
    expect(dupes(RELATIONS.map((r) => r.id))).toEqual([]);
    expect(RELATIONS.map((r) => r.id)).toEqual([...RELATION_IDS]);
    expect(dupes(GENDERS.map((g) => g.id))).toEqual([]);
    expect(GENDERS.map((g) => g.id)).toEqual([...GENDER_IDS]);
  });

  it("lists exactly the 6 owner-confirmed presets and keeps \"Other\" out of them", () => {
    expect(DENOMINATIONS).toHaveLength(6);
    expect(DENOMINATION_IDS).toEqual(["inr-10", "inr-20", "inr-50", "inr-100", "inr-500", "inr-1000"]);
    expect(DENOMINATIONS.map((d) => d.faceValueInr)).toEqual([10, 20, 50, 100, 500, 1000]);
    expect(DENOMINATION_IDS as readonly string[]).not.toContain("other");
    expect(DENOMINATION_IDS as readonly string[]).not.toContain("inr-200");
    expect(DENOMINATION_IDS as readonly string[]).not.toContain("inr-5000");
  });

  it("uses the owner-confirmed category labels", () => {
    expect(STAMP_CATEGORIES.map((c) => c.label)).toEqual(["Non-Judicial Stamp", "Judicial Stamp", "Special Adhesive Stamp"]);
  });

  it("uses the portal relation labels", () => {
    expect(RELATIONS.map((r) => r.label)).toEqual(["S/o", "D/o", "W/o", "H/o", "C/o"]);
  });

  it("derives denomination IDs from the face value", () => {
    for (const d of DENOMINATIONS) expect(d.id).toBe(`inr-${d.faceValueInr}`);
  });

  it("computes the exact government face value with no mark-up", () => {
    expect(stampValueInr("inr-100", 1)).toBe(100);
    expect(stampValueInr("inr-100", 3)).toBe(300);
    expect(stampValueInr("inr-10", 10)).toBe(100);
    expect(stampValueInr("inr-1000", 10)).toBe(10_000);
    for (const d of DENOMINATIONS) expect(stampValueInr(d.id, 7)).toBe(d.faceValueInr * 7);
    expect(() => stampValueInr("inr-100", 0)).toThrow(RangeError);
    expect(() => stampValueInr("inr-100", 1.5)).toThrow(RangeError);
  });
});
