#!/usr/bin/env node
// Forbidden-pattern scan (tech.md §6). Exit code 1 on any violation.
//
//   node scripts/check-forbidden.mjs           repo root files, src/, public/
//   node scripts/check-forbidden.mjs --build   built output in .next/ (run after `next build`)
//
// tests/ is never scanned (explicit fixtures live there). docs/ and .kiro/ are prose, not shipped.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep, posix, basename } from "node:path";
import { parseEnv } from "node:util";

const ROOT = process.cwd();
const BUILD_MODE = process.argv.includes("--build");

const SKIP_DIRS = new Set(["node_modules", ".git", ".next", ".vercel", "coverage", "tests", "test-results", "playwright-report", ".lighthouseci", "docs", ".kiro", "scripts"]);
const BINARY_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".ico", ".woff", ".woff2", ".ttf", ".otf", ".pdf", ".zip", ".mp4", ".webm", ".br", ".gz"]);
const CODE_EXT = /\.(?:[cm]?[jt]sx?)$/;

/** @type {{file: string, line: number, col: number, rule: string, why: string, excerpt: string}[]} */
const violations = [];
/** @type {string[]} */
const notices = [];

const toPosix = (p) => p.split(sep).join(posix.sep);
const rel = (abs) => toPosix(relative(ROOT, abs));
const ext = (p) => {
  const b = basename(p);
  const i = b.lastIndexOf(".");
  return i === -1 ? "" : b.slice(i).toLowerCase();
};

function walk(absDir, { skip = SKIP_DIRS } = {}) {
  /** @type {string[]} */
  const out = [];
  if (!existsSync(absDir)) return out;
  for (const entry of readdirSync(absDir, { withFileTypes: true })) {
    const abs = join(absDir, entry.name);
    if (entry.isDirectory()) {
      if (!skip.has(entry.name)) out.push(...walk(abs, { skip }));
    } else if (entry.isFile()) {
      out.push(abs);
    }
  }
  return out;
}

function lineCol(text, index) {
  let line = 1;
  let last = -1;
  for (let i = 0; i < index; i++) {
    if (text.charCodeAt(i) === 10) {
      line++;
      last = i;
    }
  }
  return { line, col: index - last };
}

function report(file, text, index, rule, why) {
  const { line, col } = lineCol(text, index);
  const lineText = text.split("\n")[line - 1] ?? "";
  const excerpt = lineText.length > 160 ? `${lineText.slice(Math.max(0, col - 60), col + 100)}` : lineText;
  violations.push({ file, line, col, rule, why, excerpt: excerpt.trim() });
}

function reportFile(file, rule, why) {
  violations.push({ file, line: 0, col: 0, rule, why, excerpt: "" });
}

// ---------------------------------------------------------------------------
// Business contact number allowlist (tech.md §6)
// ---------------------------------------------------------------------------

const SITE_FILE = "src/data/site.ts";
const PHONE_CONST = "BUSINESS_PHONE_E164";
const PHONE_CONST_2 = "BUSINESS_PHONE_2_E164";

const nationalDigits = (s) => s.replace(/\D/g, "").slice(-10);

/** Returns the national (10-digit) business number, or null when not declared yet. */
function loadBusinessPhone(srcFiles, PHONE_CONST = "BUSINESS_PHONE_E164") {
  const declRe = new RegExp(`\\b(?:const|let|var)\\s+${PHONE_CONST}\\b`, "g");
  /** @type {{file: string, index: number, text: string}[]} */
  const decls = [];
  for (const abs of srcFiles) {
    if (!CODE_EXT.test(abs)) continue;
    const text = readFileSync(abs, "utf8");
    for (const m of text.matchAll(declRe)) decls.push({ file: rel(abs), index: m.index, text });
  }
  if (decls.length === 0) return null;

  for (const d of decls) {
    if (d.file !== SITE_FILE) report(d.file, d.text, d.index, "business-phone", `${PHONE_CONST} may be declared only in ${SITE_FILE}.`);
  }
  if (decls.length > 1) {
    const d = decls[1];
    report(d.file, d.text, d.index, "business-phone", `${PHONE_CONST} must be declared exactly once.`);
  }
  const site = decls.find((d) => d.file === SITE_FILE);
  if (!site) return null;

  const literalRe = new RegExp(
    `export\\s+const\\s+${PHONE_CONST}\\s*(?::\\s*string\\s*)?=\\s*(['"])(\\+91\\d{10})\\1\\s*(?:as\\s+const\\s*)?;`,
  );
  const m = literalRe.exec(site.text);
  if (!m || !m[2]) {
    report(site.file, site.text, site.index, "business-phone", `${PHONE_CONST} must be an exported plain string literal in E.164 form, e.g. '+91XXXXXXXXXX'.`);
    return null;
  }
  return nationalDigits(m[2]);
}

// Admin alert recipient vs the Cloud API sender. Owner decision: admin alerts may go to the public
// business line (BUSINESS_PHONE_E164), so that equality is allowed. What must never happen is the
// recipient being the Cloud API sender itself: a number cannot receive its own messages, so every
// admin alert would fail. Numbers are compared by national digits and never printed.
const ADMIN_PHONE_KEYS = ["WHATSAPP_ADMIN_PHONE", "WHATSAPP_ADMIN_RECIPIENT"];
const SENDER_PHONE_KEY = "WHATSAPP_SENDER_PHONE";

let envLocalValues;
function readEnvValue(keys) {
  for (const key of keys) {
    const fromEnv = process.env[key]?.trim();
    if (fromEnv) return { value: fromEnv, key, file: "(environment)" };
  }
  if (envLocalValues === undefined) {
    const envLocal = join(ROOT, ".env.local");
    envLocalValues = existsSync(envLocal) ? parseEnv(readFileSync(envLocal, "utf8")) : {};
  }
  for (const key of keys) {
    const fromFile = envLocalValues[key]?.trim();
    if (fromFile) return { value: fromFile, key, file: ".env.local" };
  }
  return null;
}

function assertAdminNotSender() {
  const admin = readEnvValue(ADMIN_PHONE_KEYS);
  const sender = readEnvValue([SENDER_PHONE_KEY]);
  if (!admin || !sender) {
    const missing = !admin ? "WHATSAPP_ADMIN_PHONE" : SENDER_PHONE_KEY;
    notices.push(`${missing} is not set: skipped the "admin alert recipient != Cloud API sender" assertion.`);
    return;
  }
  if (nationalDigits(admin.value) === nationalDigits(sender.value)) {
    reportFile(admin.file, "whatsapp-self-loop", `${admin.key} equals ${SENDER_PHONE_KEY}. Admin alerts cannot be sent to the Cloud API sender number itself; use a different WhatsApp line.`);
  }
}

// Spec pattern (\+?91[\s-]?)?[6-9]\d{9}, widened to also catch the common "98765 43210" grouping,
// and anchored so it does not fire inside longer digit runs.
const MOBILE_RE = /(?<![\d])(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/g;

// Next.js build placeholders for dynamic route params, e.g. `%%drp:department:14d8944890663%%`
// in `.next/**/*.segment.rsc`. The hex hash can hold a 10-digit run that looks like a mobile number.
// Masked with same-length spaces so reported line and column numbers stay exact.
const NEXT_PARAM_TOKEN_RE = /%%drp:[A-Za-z0-9_-]+:[0-9a-f]+%%/g;
const maskNextTokens = (text) => text.replace(NEXT_PARAM_TOKEN_RE, (t) => " ".repeat(t.length));

function scanMobile(file, text, { business, allowBusinessHere }) {
  for (const m of maskNextTokens(text).matchAll(MOBILE_RE)) {
    if (allowBusinessHere && business.includes(nationalDigits(m[0]))) continue;
    report(file, text, m.index, "indian-mobile", "Indian mobile number pattern. The personal number must never ship (tech.md §6).");
  }
}

// ---------------------------------------------------------------------------
// Text rules
// ---------------------------------------------------------------------------

const isSrc = (f) => f.startsWith("src/");
const isRootFile = (f) => !f.includes("/");
const isCode = (f) => CODE_EXT.test(f);
const STUDIO_ALLOWED = (f) =>
  f.startsWith("src/sanity/") || f.startsWith("src/app/(studio)/") || f === "sanity.config.ts" || f === "sanity.cli.ts";

/**
 * @typedef {{ id: string, re: RegExp, why: string, applies: (f: string) => boolean, filter?: (m: RegExpMatchArray, text: string, f: string) => boolean }} Rule
 * @type {Rule[]}
 */
const SOURCE_RULES = [
  {
    id: "click-to-chat",
    re: /wa\.me\b|api\.whatsapp\.com\/send|whatsapp:\/\//gi,
    why: "No WhatsApp click-to-chat links.",
    applies: () => true,
  },
  {
    id: "public-secret",
    re: /NEXT_PUBLIC_[A-Z0-9_]*(?:TOKEN|SECRET|KEY)\b/g,
    why: "No secrets in client bundles. Only NEXT_PUBLIC_TURNSTILE_SITE_KEY is allowed.",
    applies: () => true,
    filter: (m) => m[0] !== "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  },
  {
    id: "sanity-token",
    re: /\bSANITY_API_[A-Z0-9_]+/g,
    why: "No Sanity tokens in Phase 1 (SANITY_API_VERSION is the only allowed SANITY_API_ name).",
    applies: () => true,
    filter: (m) => m[0] !== "SANITY_API_VERSION",
  },
  {
    id: "sanity-use-cdn",
    re: /\buseCdn\s*:\s*true\b/g,
    why: "useCdn: true gives stale reads after a webhook.",
    applies: (f) => isSrc(f) || isRootFile(f),
  },
  {
    id: "sanity-schema-asset",
    re: /\btype\s*:\s*['"](?:image|file)['"]/g,
    why: "Datasets are public: no image or file fields.",
    applies: (f) => f.startsWith("src/sanity/") || f === "sanity.config.ts",
  },
  {
    id: "aadhaar-field",
    re: /\bname\s*=\s*\{?\s*['"`][^'"`]*aadh?aa?r|\bregister\(\s*['"`][^'"`]*aadh?aa?r|['"]?\b\w*aadh?aa?r\w*['"]?\s*:\s*z\./gi,
    why: "No Aadhaar collection (form field name or Zod key).",
    applies: (f) => isSrc(f) && isCode(f),
  },
  {
    id: "file-input",
    re: /<input\b[^>]*\btype\s*=\s*\{?\s*['"]file['"]/gi,
    why: "No uploads in Phase 1.",
    applies: (f) => isSrc(f),
  },
  {
    id: "image-optimisation",
    re: /['"](?:next\/image|next\/legacy\/image|next-sanity\/image|next\/og)['"]|\bImageResponse\b/g,
    why: "0 image-optimisation transforms and no dynamic image generation.",
    applies: (f) => isSrc(f),
  },
  {
    id: "analytics-choke-point",
    re: /\bsendGAEvent\b|\bsendGTMEvent\b|\bdataLayer\.push\b|\bgtag\(/g,
    why: "sendGAEvent/sendGTMEvent/dataLayer.push/gtag( only in src/lib/analytics/track.ts and src/components/analytics/*.",
    applies: (f) => isSrc(f) && f !== "src/lib/analytics/track.ts" && !f.startsWith("src/components/analytics/"),
  },
  {
    id: "dangerous-html",
    re: /\bdangerouslySetInnerHTML\b/g,
    why: "dangerouslySetInnerHTML only in src/components/seo/json-ld.tsx.",
    applies: (f) => isSrc(f) && f !== "src/components/seo/json-ld.tsx",
  },
  {
    id: "revalidate-tag-single-arg",
    re: /\brevalidateTag\(\s*['"][^'"]+['"]\s*\)/g,
    why: "Single-argument revalidateTag is deprecated in Next 16. Pass a profile, e.g. { expire: 0 }.",
    applies: (f) => isSrc(f),
  },
  {
    id: "banned-segment-export",
    re: /\bexport\s+const\s+(?:dynamic|dynamicParams|revalidate|runtime|fetchCache)\b/g,
    why: "Segment export removed under Cache Components.",
    applies: (f) => isSrc(f),
  },
  {
    id: "console-log",
    re: /\bconsole\.(?:log|info|debug)\(/g,
    why: "Use logger (PII-free telemetry).",
    applies: (f) => isSrc(f),
  },
  {
    id: "studio-import",
    re: /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)['"](?:sanity(?:\/[^'"]*)?|next-sanity\/studio|styled-components|@sanity\/vision)['"]/g,
    why: "Studio code only in src/sanity/**, sanity.config.ts, sanity.cli.ts and src/app/(studio)/**.",
    applies: (f) => (isSrc(f) || isRootFile(f)) && isCode(f) && !STUDIO_ALLOWED(f),
  },
  {
    id: "standalone-sanity-client",
    re: /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)['"]@sanity\/client(?:\/[^'"]*)?['"]/g,
    why: "Import createClient from next-sanity; a second @sanity/client copy doubles the bundle.",
    applies: (f) => (isSrc(f) || isRootFile(f)) && isCode(f),
  },
  {
    id: "superlative-copy",
    // Mirrors BANNED in src/lib/domain/services/banned-words.ts. "official" alone is allowed
    // (e.g. "official channels"); only government-impersonation phrases are banned, and
    // "official website" is allowed when it labels the outbound Government link.
    re: /\b(?:best|top|No\.\s?1|number one|expert|guaranteed|cheapest|official\s+(?:website(?!\s*\(opens the Government site\))|portal|partner|notary|stamp)|govt\.?\s+approved)\b|\b100\s?%/gi,
    why: "BCI Rule 36 and government-affiliation rules: no superlatives or government-impersonation claims (official website/portal/partner/notary/stamp, govt approved).",
    applies: (f) => f.startsWith("src/content/") || f === "src/data/services-fallback.ts",
  },
];

/** Whole-file rules that need more than one regex. */
function scanSanityClient(file, text) {
  if (!/['"]next-sanity['"]/.test(text) || !/\bcreateClient\s*\(/.test(text)) return;
  const at = text.search(/\bcreateClient\s*\(/);
  if (!/\bperspective\s*:\s*['"]published['"]/.test(text)) {
    report(file, text, at, "sanity-perspective", "Every website Sanity client sets perspective: 'published'.");
  }
  for (const m of text.matchAll(/\btoken\s*:/g)) {
    report(file, text, m.index, "sanity-token-option", "No token option on any website Sanity client.");
  }
}

let documentTypeCount = 0;
function scanSanitySchema(file, text) {
  if (!(file.startsWith("src/sanity/") || file === "sanity.config.ts")) return;
  for (const m of text.matchAll(/\btype\s*:\s*['"]document['"]/g)) {
    documentTypeCount++;
    if (!/\bname\s*:\s*['"]coreService['"]/.test(text) || documentTypeCount > 1) {
      report(file, text, m.index, "sanity-document-type", "coreService is the only allowed document type.");
    }
  }
}

const API_ALLOWED = (spec) => {
  if (spec === "next" || spec.startsWith("next/")) return !/^next\/(?:image|legacy\/image|og)$/.test(spec);
  if (spec === "server-only" || spec === "next-sanity/webhook") return true;
  if (spec.startsWith("@/lib/adapters")) return false;
  return spec.startsWith("@/lib/") || spec.startsWith("@/emails/"); // relative imports rejected: use @/
};

function scanApiImports(file, text) {
  if (!file.startsWith("src/app/api/") || !isCode(file)) return;
  const re = /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|^\s*import\s+)['"]([^'"]+)['"]/gm;
  for (const m of text.matchAll(re)) {
    const spec = m[1] ?? "";
    if (!API_ALLOWED(spec)) {
      report(file, text, m.index, "api-import-boundary", `Route handlers may import only next/*, server-only, next-sanity/webhook, @/lib/** (no adapters) and @/emails/** (got "${spec}").`);
    }
  }
}

// ---------------------------------------------------------------------------
// File-level rules
// ---------------------------------------------------------------------------

function scanFileNames(allFiles) {
  for (const f of allFiles) {
    const name = basename(f);
    if (/^(?:proxy|middleware)\.(?:[cm]?[jt]sx?)$/.test(name)) {
      reportFile(f, "proxy-middleware", "No proxy.ts or middleware.ts: 0 Edge Middleware/Proxy invocations (tech.md §8).");
    }
    if (f.startsWith("src/app/") && /^(?:opengraph-image|twitter-image|icon|apple-icon)\.(?:[cm]?[jt]sx?)$/.test(name)) {
      reportFile(f, "generated-image", "No dynamic image generation: use a static image file instead.");
    }
  }
}

function scanVercelJson() {
  const p = join(ROOT, "vercel.json");
  if (!existsSync(p)) return;
  try {
    const json = JSON.parse(readFileSync(p, "utf8"));
    if (json && typeof json === "object" && "crons" in json) reportFile("vercel.json", "vercel-crons", "0 cron jobs on Hobby (tech.md §8).");
  } catch {
    reportFile("vercel.json", "vercel-json", "vercel.json is not valid JSON.");
  }
}

const FORBIDDEN_PACKAGES = [
  { re: /^@vercel\/(?:analytics|speed-insights)$/, why: "GA4 and Search Console replace Vercel Analytics/Speed Insights." },
  { re: /^@sanity\/client$/, why: "next-sanity brings @sanity/client; a direct copy doubles the bundle." },
  { re: /whatsapp|baileys|^facebook-nodejs-business-sdk$|^fb$|^@meta[-/]/i, why: "No WhatsApp/Meta SDK: Cloud API is called with native fetch." },
];

function scanPackageJson() {
  const p = join(ROOT, "package.json");
  const pkg = JSON.parse(readFileSync(p, "utf8"));
  for (const field of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) {
    for (const name of Object.keys(pkg[field] ?? {})) {
      for (const rule of FORBIDDEN_PACKAGES) {
        if (rule.re.test(name)) reportFile("package.json", "forbidden-package", `${field}.${name}: ${rule.why}`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Runners
// ---------------------------------------------------------------------------

function isTextFile(abs) {
  return !BINARY_EXT.has(ext(abs));
}

function runSource() {
  const rootFiles = readdirSync(ROOT, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name !== "package-lock.json" && /\.(?:[cm]?[jt]sx?|json)$/.test(e.name))
    .map((e) => join(ROOT, e.name));
  const srcFiles = walk(join(ROOT, "src"));
  const publicFiles = walk(join(ROOT, "public"));
  const everyFile = walk(ROOT).map(rel); // for proxy/middleware "any location"

  const business = [loadBusinessPhone(srcFiles), loadBusinessPhone(srcFiles, PHONE_CONST_2)].filter(Boolean);
  assertAdminNotSender();

  for (const abs of [...rootFiles, ...srcFiles, ...publicFiles]) {
    if (!isTextFile(abs)) continue;
    const f = rel(abs);
    const text = readFileSync(abs, "utf8");

    for (const rule of SOURCE_RULES) {
      if (!rule.applies(f)) continue;
      for (const m of text.matchAll(rule.re)) {
        if (rule.filter && !rule.filter(m, text, f)) continue;
        report(f, text, m.index, rule.id, rule.why);
      }
    }

    if (isSrc(f) || f.startsWith("public/")) {
      // In src/ the literal is allowed only where it is declared; in public/ any formatting is allowed.
      scanMobile(f, text, { business, allowBusinessHere: f === SITE_FILE || f.startsWith("public/") });
    }
    if (isCode(f)) {
      scanSanityClient(f, text);
      scanSanitySchema(f, text);
      scanApiImports(f, text);
    }
  }

  scanFileNames(everyFile);
  scanVercelJson();
  scanPackageJson();
  return rootFiles.length + srcFiles.length + publicFiles.length;
}

// Build output: only what is served to browsers or prerendered (client chunks, HTML, RSC payloads,
// route metadata). Server chunks of node_modules are excluded: they never reach the browser and
// carry vendor strings that are not ours.
const BUILD_RULES = [
  { id: "click-to-chat", re: /wa\.me\b|api\.whatsapp\.com\/send|whatsapp:\/\//gi, why: "No WhatsApp click-to-chat links in the build output." },
  { id: "sanity-token", re: /\bSANITY_API_(?!VERSION\b)[A-Z0-9_]+/g, why: "No Sanity token names in the build output." },
  { id: "public-secret", re: /NEXT_PUBLIC_(?!TURNSTILE_SITE_KEY\b)[A-Z0-9_]*(?:TOKEN|SECRET|KEY)\b/g, why: "No secret-like public env names in the build output." },
  { id: "image-optimisation", re: /\/_next\/image\b/g, why: "No /_next/image references (0 image transforms)." },
];

// Studio route outputs in .next/server/app (the (studio) group and its /studio prerender).
const isStudioOutput = (relToApp) => /^(?:\(studio\)|studio)(?:\/|\.|$)/.test(relToApp);
const CHUNK_REF = /static\/chunks\/[\w.-]+\.(?:js|css)/g;

/**
 * Chunks reachable only from the Studio route. Sanity's own Studio code ships vendor help text
 * that names SANITY_API_TOKEN; those chunks never load on public pages, so only the token-name
 * rule is skipped for them. Every other build rule still applies to Studio chunks.
 */
function studioOnlyChunks(nextDir, appFiles) {
  const reach = (seeds) => {
    const seen = new Set();
    const queue = [...seeds];
    while (queue.length) {
      const ref = queue.pop();
      if (seen.has(ref)) continue;
      seen.add(ref);
      const abs = join(nextDir, ref);
      if (ref.endsWith(".js") && existsSync(abs)) for (const m of readFileSync(abs, "utf8").matchAll(CHUNK_REF)) queue.push(m[0]);
    }
    return seen;
  };
  const seeds = { studio: new Set(), public: new Set() };
  for (const abs of appFiles) {
    const relToApp = toPosix(relative(join(nextDir, "server", "app"), abs));
    const bucket = isStudioOutput(relToApp) ? seeds.studio : seeds.public;
    for (const m of readFileSync(abs, "utf8").matchAll(CHUNK_REF)) bucket.add(m[0]);
  }
  const pub = reach(seeds.public);
  return new Set([...reach(seeds.studio)].filter((c) => !pub.has(c)).map((c) => toPosix(join(".next", c))));
}

function runBuild() {
  const nextDir = join(ROOT, ".next");
  if (!existsSync(join(nextDir, "BUILD_ID"))) {
    console.error("check-forbidden --build: no .next/BUILD_ID. Run `npm run build` first.");
    process.exit(2);
  }
  const srcAll = walk(join(ROOT, "src"));
  const business = [loadBusinessPhone(srcAll), loadBusinessPhone(srcAll, PHONE_CONST_2)].filter(Boolean);
  assertAdminNotSender();

  const keep = (abs) => isTextFile(abs) && !abs.endsWith(".map") && !abs.endsWith(".nft.json");
  const appFiles = walk(join(nextDir, "server", "app"), { skip: new Set() }).filter(keep);
  const files = [...walk(join(nextDir, "static"), { skip: new Set() }).filter(keep), ...appFiles];
  const studioOnly = studioOnlyChunks(nextDir, appFiles);
  let skippedStudioTokenNames = 0;

  for (const abs of files) {
    const f = rel(abs);
    const text = readFileSync(abs, "utf8");
    for (const rule of BUILD_RULES) {
      for (const m of text.matchAll(rule.re)) {
        if (rule.id === "sanity-token" && studioOnly.has(f)) {
          skippedStudioTokenNames++;
          continue;
        }
        report(f, text, m.index, rule.id, rule.why);
      }
    }
    scanMobile(f, text, { business, allowBusinessHere: true });
  }
  if (skippedStudioTokenNames > 0) {
    notices.push(`${skippedStudioTokenNames} SANITY_API_* name(s) in ${studioOnly.size} Studio-only chunks ignored (Sanity vendor text; never loaded by public pages).`);
  }

  for (const name of ["middleware.js", "proxy.js", "edge-runtime-webpack.js"]) {
    if (existsSync(join(nextDir, "server", name))) reportFile(`.next/server/${name}`, "proxy-middleware", "Middleware/Proxy output present.");
  }
  return files.length;
}

const scanned = BUILD_MODE ? runBuild() : runSource();

for (const n of notices) console.warn(`notice: ${n}`);
if (violations.length > 0) {
  console.error(`check-forbidden${BUILD_MODE ? " --build" : ""}: ${violations.length} violation(s) in ${scanned} files\n`);
  for (const v of violations) {
    const loc = v.line ? `${v.file}:${v.line}:${v.col}` : v.file;
    console.error(`  ${loc}  [${v.rule}] ${v.why}`);
    if (v.excerpt && v.rule !== "indian-mobile") console.error(`      ${v.excerpt}`);
  }
  process.exit(1);
}
console.log(`check-forbidden${BUILD_MODE ? " --build" : ""}: OK (${scanned} files)`);
