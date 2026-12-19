// Static allowlist redirects for unknown dynamic params (docs/06 §4.1, tech.md §8).
//
// Under Cache Components a param missing from generateStaticParams renders on demand, which
// costs a function invocation. These rules send every unknown param (and any deeper path under
// these prefixes) to its parent listing with a 308 before it reaches a function. They are built
// from the same constants as generateStaticParams, so the two cannot drift apart.
//
// Imported by next.config.ts, so this module and its imports use relative paths and stay pure TS.

import { CATALOGUE_KIND_SEGMENTS, CATALOGUE_KINDS, categorySlugsByKind } from "../../data/catalogue/categories";
import { MEESEVA_DEPARTMENT_IDS } from "../../data/meeseva/departments";
import { SERVICE_KEYS } from "../domain/services/keys";

export interface StaticRedirect {
  source: string;
  destination: string;
  permanent: true;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** `a|b|c` for a path-to-regexp group. Throws (failing the build) on a malformed slug. */
function alternation(slugs: readonly string[], what: string): string {
  if (slugs.length === 0) throw new Error(`unknownParamRedirects: empty allowlist for ${what}.`);
  for (const s of slugs) {
    if (!SLUG.test(s)) throw new Error(`unknownParamRedirects: invalid slug "${s}" in ${what}.`);
  }
  if (new Set(slugs).size !== slugs.length) throw new Error(`unknownParamRedirects: duplicate slug in ${what}.`);
  return slugs.join("|");
}

/**
 * Rules for one `/<prefix>/:param` segment with a known allowlist. Order matters (first match wins):
 *   1. deeper path under a known value → that value's page
 *   2. any other value (incl. deeper paths) → the parent listing
 */
function allowlist(prefix: string, param: string, slugs: readonly string[], what: string): StaticRedirect[] {
  const known = alternation(slugs, what);
  // In the lookahead below, `$` is the end of the whole path (Next compiles the source into one regex),
  // not the end of the parameter. A known value is therefore excluded when followed by `/` as well;
  // otherwise `.+` would swallow `/documents/affidavits/<category>` as one unknown "kind".
  return [
    { source: `${prefix}/:${param}(${known})/:rest+`, destination: `${prefix}/:${param}`, permanent: true },
    { source: `${prefix}/:${param}((?!(?:${known})(?:/|$)).+)`, destination: prefix, permanent: true },
  ];
}

export function unknownParamRedirects(): StaticRedirect[] {
  const categories = categorySlugsByKind();

  const perKind = CATALOGUE_KINDS.flatMap((kind): StaticRedirect[] => {
    const base = `/documents/${CATALOGUE_KIND_SEGMENTS[kind]}`;
    const slugs = categories[kind];
    // Until the Day 3 catalogue lands, a kind has no hub pages: send everything below it to the kind index.
    if (slugs.length === 0) return [{ source: `${base}/:rest+`, destination: base, permanent: true }];
    return allowlist(base, "category", slugs, `catalogue categories (${kind})`);
  });

  return [
    ...allowlist("/services", "slug", SERVICE_KEYS, "SERVICE_KEYS"),
    // Kind-specific rules must precede the unknown-kind rule, which would otherwise catch /documents/<kind>/<x>.
    ...perKind,
    {
      source: `/documents/:kind((?!(?:${alternation(CATALOGUE_KINDS.map((k) => CATALOGUE_KIND_SEGMENTS[k]), "catalogue kinds")})(?:/|$)).+)`,
      destination: "/documents",
      permanent: true,
    },
    ...allowlist("/meeseva-checklist", "department", MEESEVA_DEPARTMENT_IDS, "MEESEVA_DEPARTMENT_IDS"),
  ];
}
