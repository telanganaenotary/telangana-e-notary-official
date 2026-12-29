#!/usr/bin/env node
// Vercel Hobby budget + bundle budget assertions on the build output (tech.md §8, docs/06 §6).
//
//   node scripts/check-budgets.mjs                    assert budgets (run after `next build`)
//   node scripts/check-budgets.mjs --record-baseline  also freeze the shared first-load JS baseline
//
// Writes .next/budgets-report.json. Exit code 1 on any violation.

import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, posix, relative, sep } from "node:path";
import { gzipSync } from "node:zlib";

const ROOT = process.cwd();
const NEXT = join(ROOT, ".next");
const BASELINE_FILE = join(ROOT, "scripts", "budgets.baseline.json");
const RECORD = process.argv.includes("--record-baseline");

const KB = 1024;
const BUDGET = {
  // Shared first-load JS: frozen baseline (scripts/budgets.baseline.json) +5 %. docs/06 §6:
  // 133.7 KB baseline (Next 16.5 / React 19.3), CI limit 140.3 KB. The old 110 KB target is retired.
  baselineTolerance: 1.05,
  contentRouteJsGzip: 15 * KB, // route JS on top of the shared JS
  formRouteJsGzip: 80 * KB,
  cssGzip: 25 * KB,
  fontFiles: 2, // preloaded variable WOFF2 files per page (docs/06 §6)
  fontBytes: 120 * KB,
};
// Pages that host an enquiry form island (docs/06 §6 "form pages").
const FORM_ROUTE = /^\/services\/[^/]+$/;
// Explicit maxDuration per route handler (tech.md §8). Any other handler must still export one.
const EXPECTED_MAX_DURATION = { "/api/enquiry": 60, "/api/revalidate": 15, "/api/whatsapp/webhook": 15, "/api/whatsapp/flush": 30 };
const HOBBY_MAX_DURATION = 300;
// Error fallbacks are prerendered but are not navigation targets; they are reported, not budgeted.
const NOT_BUDGETED = new Set(["/_global-error"]);
// Non-public routes whose single prerendered shell is complete and static, so any path under them
// is served without a function call. The Studio reads no params and routes client-side.
// Public dynamic routes must instead return every param and redirect the rest (docs/06 §4.1).
const STATIC_SHELL_ROUTES = new Set(["/studio/[[...tool]]"]);

/** @type {string[]} */
const failures = [];
const fail = (msg) => failures.push(msg);
const toPosix = (p) => p.split(sep).join(posix.sep);
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const fmt = (bytes) => `${(bytes / KB).toFixed(1)} KB`;

if (!existsSync(join(NEXT, "BUILD_ID"))) {
  console.error("check-budgets: no .next/BUILD_ID. Run `npm run build` first.");
  process.exit(2);
}

// 1. vercel.json is exactly { "regions": ["bom1"] } (single region, no crons).
{
  const p = join(ROOT, "vercel.json");
  if (!existsSync(p)) fail("vercel.json is missing; it must be { \"regions\": [\"bom1\"] }.");
  else {
    const v = readJson(p);
    const keys = Object.keys(v);
    const ok = keys.length === 1 && Array.isArray(v.regions) && v.regions.length === 1 && v.regions[0] === "bom1";
    if (!ok) fail(`vercel.json must be exactly { "regions": ["bom1"] } (got keys: ${keys.join(", ") || "none"}).`);
  }
}

// 2. 0 Edge Middleware / Proxy.
{
  const mm = readJson(join(NEXT, "server", "middleware-manifest.json"));
  if (Object.keys(mm.middleware ?? {}).length > 0) fail("middleware-manifest.json lists middleware/proxy entries.");
  if (Object.keys(mm.functions ?? {}).length > 0) fail("middleware-manifest.json lists edge functions.");
  for (const name of ["middleware.js", "proxy.js"]) {
    if (existsSync(join(NEXT, "server", name))) fail(`.next/server/${name} exists.`);
  }
}

// 3. 0 image-optimisation transforms.
{
  const cfg = readJson(join(NEXT, "required-server-files.json")).config;
  if (cfg?.images?.unoptimized !== true) fail("next.config images.unoptimized must be true.");
}

// 4. Every page route is fully prerendered (no postponed/dynamic holes, no on-demand params).
const prerender = readJson(join(NEXT, "prerender-manifest.json"));
const appPaths = readJson(join(NEXT, "server", "app-paths-manifest.json"));
const staticRedirects = readJson(join(NEXT, "routes-manifest.json")).redirects ?? [];
/** @type {{route: string, kind: string}[]} */
const routeTable = [];
{
  for (const key of Object.keys(appPaths)) {
    if (key.endsWith("/route")) {
      const route = key.slice(0, -"/route".length) || "/";
      routeTable.push({ route, kind: "handler" });
      continue;
    }
    if (!key.endsWith("/page")) continue;
    const route = key.slice(0, -"/page".length).replace(/\/\([^/)]+\)/g, "") || "/";

    if (route.includes("[")) {
      const dyn = prerender.dynamicRoutes?.[route];
      const concrete = Object.values(prerender.routes).filter((r) => r.srcRoute === route).length;
      if (dyn && STATIC_SHELL_ROUTES.has(route)) {
        // One complete static shell serves every path (no request-time compute).
        if (dyn.response !== "complete" || dyn.compute !== "static") {
          fail(`${route}: shell must be complete and static (got response ${dyn.response}, compute ${dyn.compute}).`);
        }
        routeTable.push({ route, kind: "static shell (all paths)" });
        continue;
      }
      if (!dyn) fail(`${route}: dynamic page is not prerendered (missing generateStaticParams?).`);
      else if (concrete === 0) fail(`${route}: generateStaticParams returned no params.`);
      else if (dyn.fallback !== false) {
        // Under Cache Components `dynamicParams` does not exist, so Next reports `fallback: null` for
        // every dynamic page. An unknown param is then safe only if next.config.ts answers it with a
        // 308 allowlist redirect first (docs/06 A4.1, tech.md A2). Require that redirect for the
        // parent of every prerendered path, so a new category or kind without a rule fails here.
        const param = /\[([^\]/]+)\]$/.exec(route)?.[1] ?? "";
        const parents = new Set(
          Object.entries(prerender.routes)
            .filter(([, r]) => r.srcRoute === route)
            .map(([path]) => path.slice(0, path.lastIndexOf("/"))),
        );
        const unguarded = [...parents].filter(
          (parent) => !staticRedirects.some((r) => r.statusCode === 308 && !r.has && String(r.source).startsWith(`${parent}/:${param}((?!(?:`)),
        );
        if (dyn.fallback !== null || unguarded.length > 0) {
          fail(`${route}: unknown params can render on demand (fallback ${JSON.stringify(dyn.fallback)}${unguarded.length ? `; no 308 redirect for an unknown ${param} under ${unguarded.join(", ")}` : ""}).`);
        }
      }
      routeTable.push({ route, kind: `static ×${concrete}` });
      continue;
    }
    if (!prerender.routes[route]) {
      fail(`${route}: not prerendered (renders per request).`);
      routeTable.push({ route, kind: "DYNAMIC" });
      continue;
    }
    routeTable.push({ route, kind: "static" });
  }
  for (const route of Object.keys(prerender.routes)) {
    const meta = join(NEXT, "server", "app", `${route === "/" ? "index" : route.slice(1)}.meta`);
    if (existsSync(meta) && readJson(meta).postponed) fail(`${route}: prerender has postponed (request-time) holes.`);
  }
}

// 5. Explicit maxDuration on every route handler (source of truth: src/app/api/**/route.ts).
/** @type {Record<string, number | null>} */
const maxDurations = {};
{
  const apiDir = join(ROOT, "src", "app", "api");
  const walk = (dir) =>
    existsSync(dir)
      ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))
      : [];
  for (const file of walk(apiDir).filter((f) => /[\\/]route\.[cm]?[jt]s$/.test(f))) {
    const route = "/" + toPosix(relative(join(ROOT, "src", "app"), file)).replace(/\/route\.[cm]?[jt]s$/, "");
    const m = /export\s+const\s+maxDuration\s*=\s*(\d+)\s*;/.exec(readFileSync(file, "utf8"));
    const value = m ? Number(m[1]) : null;
    maxDurations[route] = value;
    if (value === null) fail(`${route}: missing \`export const maxDuration = <seconds>\`.`);
    else if (value < 1 || value > HOBBY_MAX_DURATION) fail(`${route}: maxDuration ${value} outside 1–${HOBBY_MAX_DURATION} s.`);
    const expected = EXPECTED_MAX_DURATION[route];
    if (expected !== undefined && value !== expected) fail(`${route}: maxDuration must be ${expected} (got ${value}).`);
  }
  const fcm = join(NEXT, "server", "functions-config-manifest.json");
  if (existsSync(fcm)) {
    for (const [fn, conf] of Object.entries(readJson(fcm).functions ?? {})) {
      const route = fn.replace(/\/route$/, "");
      if (route in maxDurations && conf?.maxDuration !== maxDurations[route]) {
        fail(`${route}: built maxDuration ${conf?.maxDuration} differs from source ${maxDurations[route]}.`);
      }
    }
  }
}

// 6. First-load JS and CSS (gzip, level 9) per prerendered HTML route.
/** @type {Map<string, number>} */
const gzCache = new Map();
const gz = (assetPath) => {
  if (!gzCache.has(assetPath)) {
    const abs = join(NEXT, assetPath.replace(/^\/_next\//, "").split("?")[0] ?? "");
    gzCache.set(assetPath, existsSync(abs) ? gzipSync(readFileSync(abs), { level: 9 }).length : 0);
  }
  return gzCache.get(assetPath) ?? 0;
};

/** @type {{route: string, js: Set<string>, css: Set<string>}[]} */
const pages = [];
for (const route of Object.keys(prerender.routes)) {
  const html = join(NEXT, "server", "app", `${route === "/" ? "index" : route.slice(1)}.html`);
  if (!existsSync(html)) continue;
  const text = readFileSync(html, "utf8");
  const js = new Set();
  const css = new Set();
  for (const m of text.matchAll(/<script\b([^>]*)>/g)) {
    const attrs = m[1] ?? "";
    const src = /\bsrc="([^"]+)"/.exec(attrs)?.[1];
    // noModule polyfills are skipped by every browser that supports ES modules.
    if (src?.startsWith("/_next/") && !/\bnoModule\b/i.test(attrs)) js.add(src);
  }
  for (const m of text.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"/g)) {
    if (m[1]?.startsWith("/_next/")) css.add(m[1]);
  }
  pages.push({ route, js, css });
}

const budgeted = pages.filter((p) => !NOT_BUDGETED.has(p.route));
const shared = budgeted.length
  ? [...(budgeted[0]?.js ?? [])].filter((src) => budgeted.every((p) => p.js.has(src)))
  : [];
const sharedSet = new Set(shared);
const sharedBytes = shared.reduce((n, s) => n + gz(s), 0);

const baseline = existsSync(BASELINE_FILE) ? readJson(BASELINE_FILE) : null;
// The frozen baseline +5 % is the only shared-JS limit (docs/06 §6). Without a baseline the check
// fails, because an unfrozen limit would silently accept any growth.
/** @type {number | null} */
let sharedLimit = null;
if (RECORD) {
  sharedLimit = Math.round(sharedBytes * BUDGET.baselineTolerance);
} else if (baseline) {
  sharedLimit = Math.round(baseline.sharedFirstLoadJsGzipBytes * BUDGET.baselineTolerance);
} else {
  fail("No frozen baseline in scripts/budgets.baseline.json. Run `npm run budgets:record-baseline` once, with an agreed reason.");
}
if (sharedLimit !== null && sharedBytes > sharedLimit) {
  fail(`Shared first-load JS ${fmt(sharedBytes)} gzip exceeds ${fmt(sharedLimit)} (frozen baseline +5 %).`);
}

const perRoute = pages.map((p) => {
  const routeJs = [...p.js].filter((s) => !sharedSet.has(s)).reduce((n, s) => n + gz(s), 0);
  const css = [...p.css].reduce((n, s) => n + gz(s), 0);
  const isForm = FORM_ROUTE.test(p.route);
  const limit = isForm ? BUDGET.formRouteJsGzip : BUDGET.contentRouteJsGzip;
  if (!NOT_BUDGETED.has(p.route)) {
    if (routeJs > limit) fail(`${p.route}: route JS ${fmt(routeJs)} gzip exceeds +${fmt(limit)} (${isForm ? "form" : "content"} page).`);
    if (css > BUDGET.cssGzip) fail(`${p.route}: CSS ${fmt(css)} gzip exceeds ${fmt(BUDGET.cssGzip)}.`);
  }
  return { route: p.route, type: isForm ? "form" : "content", firstLoadJsGzip: sharedBytes + routeJs, routeJsGzip: routeJs, cssGzip: css, budgeted: !NOT_BUDGETED.has(p.route) };
});

// 7. Fonts (docs/06 §6): at most 2 preloaded WOFF2 files per page, ≤ 120 KB together (raw bytes:
// WOFF2 is already compressed). Source: the font preload list next/font writes for each page.
/** @type {{ page: string, files: number, bytes: number }[]} */
const fontPreloads = [];
{
  const manifest = join(NEXT, "server", "next-font-manifest.json");
  if (!existsSync(manifest)) fail(".next/server/next-font-manifest.json is missing.");
  else {
    for (const [page, files] of Object.entries(readJson(manifest).app ?? {})) {
      const list = Array.isArray(files) ? files : [];
      const bytes = list.reduce((n, f) => {
        const abs = join(NEXT, f);
        if (!existsSync(abs)) fail(`${page}: preloaded font ${f} is missing from .next.`);
        return n + (existsSync(abs) ? readFileSync(abs).length : 0);
      }, 0);
      fontPreloads.push({ page, files: list.length, bytes });
      if (list.length > BUDGET.fontFiles) fail(`${page}: ${list.length} preloaded font files (limit ${BUDGET.fontFiles}).`);
      if (bytes > BUDGET.fontBytes) fail(`${page}: preloaded fonts ${fmt(bytes)} exceed ${fmt(BUDGET.fontBytes)}.`);
    }
  }
}

// ---------------------------------------------------------------------------

const nextVersion = readJson(join(ROOT, "node_modules", "next", "package.json")).version;
const report = {
  generatedAt: new Date().toISOString(),
  next: nextVersion,
  sharedFirstLoadJsGzipBytes: sharedBytes,
  sharedLimitBytes: sharedLimit,
  sharedChunks: shared.map((s) => ({ file: s, gzipBytes: gz(s) })),
  routes: perRoute,
  routeTable,
  maxDurations,
  fontPreloads,
  failures,
};
writeFileSync(join(NEXT, "budgets-report.json"), JSON.stringify(report, null, 2) + "\n");

console.log(`check-budgets (next ${nextVersion})`);
console.log(`  shared first-load JS: ${fmt(sharedBytes)} gzip (limit ${sharedLimit === null ? "none" : fmt(sharedLimit)}${baseline ? `, baseline ${fmt(baseline.sharedFirstLoadJsGzipBytes)}` : ", no baseline yet"})`);
for (const r of perRoute) {
  console.log(`  ${r.route.padEnd(28)} first-load ${fmt(r.firstLoadJsGzip).padStart(9)}  route +${fmt(r.routeJsGzip).padStart(8)}  css ${fmt(r.cssGzip).padStart(8)}  ${r.budgeted ? r.type : "not budgeted"}`);
}
for (const r of routeTable) console.log(`  route ${r.route} → ${r.kind}`);
{
  const worst = fontPreloads.reduce((a, b) => (b.bytes > a.bytes ? b : a), { page: "none", files: 0, bytes: 0 });
  console.log(`  preloaded fonts: max ${worst.files} file(s), ${fmt(worst.bytes)} (limit ${BUDGET.fontFiles} files, ${fmt(BUDGET.fontBytes)})`);
}

if (RECORD) {
  if (failures.length > 0) {
    console.error("check-budgets: refusing to record a baseline while budgets fail.");
  } else {
    const data = {
      sharedFirstLoadJsGzipBytes: sharedBytes,
      recordedAt: report.generatedAt,
      next: nextVersion,
      method: "gzip level 9 of /_next/ <script src> chunks shared by every budgeted prerendered route; noModule polyfills excluded",
    };
    writeFileSync(BASELINE_FILE, JSON.stringify(data, null, 2) + "\n");
    console.log(`  baseline recorded → scripts/budgets.baseline.json (${fmt(sharedBytes)}; limit becomes ${fmt(sharedLimit ?? 0)})`);
  }
}

if (failures.length > 0) {
  console.error(`\ncheck-budgets: ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log("check-budgets: OK");
