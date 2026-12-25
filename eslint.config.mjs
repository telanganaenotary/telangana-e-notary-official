import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Import boundaries (structure.md §3, tech.md §6 and §8).
// In flat config, when several blocks set `no-restricted-imports` for the same file, the
// last block REPLACES the earlier options. Every scope below therefore lists all the
// restrictions that apply to it, and blocks go from general to specific.

/** 0 image transforms and no dynamic image generation (tech.md §8). */
const noImageOptimisation = {
  paths: [
    { name: "next/image", message: "No next/image: images are unoptimized static assets (tech.md §8)." },
    { name: "next/legacy/image", message: "No next/image (tech.md §8)." },
    { name: "next/og", message: "No ImageResponse: OG images are static files (tech.md §8)." },
    { name: "next-sanity/image", message: "No Sanity images in Phase 1 (tech.md §6)." },
  ],
  patterns: [],
};

/** The website uses next-sanity's client; a second @sanity/client copy doubles the bundle. */
const noStandaloneSanityClient = {
  paths: [{ name: "@sanity/client", message: "Import createClient from next-sanity (tech.md §1)." }],
  patterns: [{ group: ["@sanity/client/*"], message: "Import from next-sanity (tech.md §1)." }],
};

/** Studio code stays out of public bundles (tech.md §6). */
const noStudioCode = {
  paths: [
    { name: "sanity", message: "Studio code only in src/sanity/**, sanity.config.ts and src/app/(studio)/**." },
    { name: "next-sanity/studio", message: "Studio code only in src/app/(studio)/**." },
    { name: "styled-components", message: "styled-components is loaded only by the Studio." },
    { name: "@sanity/vision", message: "Vision is Studio-only, development only." },
  ],
  patterns: [
    { group: ["sanity/*"], message: "Studio code only in src/sanity/**, sanity.config.ts and src/app/(studio)/**." },
  ],
};

/** Studio schema/config run in the browser: no server modules or secrets. */
const noServerInBrowser = {
  paths: [
    { name: "server-only", message: "Studio code is bundled into the browser (structure.md §3)." },
    { name: "@/lib/env/server", message: "No server env in Studio code (structure.md §3)." },
    { name: "@/lib/container", message: "No composition root in Studio code (structure.md §3)." },
  ],
  patterns: [{ group: ["@/lib/adapters", "@/lib/adapters/**"], message: "No adapters in Studio code." }],
};

/** Components never reach adapters, server env or the container (structure.md §3). */
const componentBoundary = {
  paths: [
    { name: "@/lib/env/server", message: "Components never read server env (structure.md §3)." },
    { name: "@/lib/container", message: "Components receive data via props (structure.md §3)." },
  ],
  patterns: [{ group: ["@/lib/adapters", "@/lib/adapters/**"], message: "Components never import adapters." }],
};

/** Routes get adapters only from the container (structure.md §3). */
const noDirectAdapters = {
  paths: [],
  patterns: [
    { group: ["@/lib/adapters", "@/lib/adapters/**"], message: "Get adapters from @/lib/container (structure.md §3)." },
  ],
};

/** Domain and ports are pure TypeScript + Zod (structure.md §3). */
const pureDomain = {
  paths: [
    { name: "react", message: "lib/domain and lib/ports are framework-free." },
    { name: "react-dom", message: "lib/domain and lib/ports are framework-free." },
    { name: "next", message: "lib/domain and lib/ports are framework-free." },
    { name: "next-sanity", message: "lib/domain and lib/ports are vendor-free." },
    { name: "resend", message: "lib/domain and lib/ports are vendor-free." },
    { name: "server-only", message: "lib/domain must stay importable by client forms." },
  ],
  patterns: [
    {
      group: ["next/*", "next-sanity/*", "@upstash/*", "@react-email/*", "@/lib/adapters", "@/lib/adapters/**", "@/lib/container", "@/lib/env/*"],
      message: "lib/domain and lib/ports import only TypeScript, Zod and other domain modules.",
    },
  ],
};

/**
 * Route handlers: allow only next/*, server-only, next-sanity/webhook, @/lib/** (minus adapters)
 * and @/emails/** (tech.md §6 and §8). A regex is used because gitignore-style `group` negation
 * cannot re-include `next-sanity/webhook` or `@/lib/**` once their parent segment is excluded.
 * Relative imports are rejected: use the `@/` alias.
 */
const apiAllowlist = {
  paths: [...noImageOptimisation.paths],
  patterns: [
    {
      regex: "^(?!(?:next(?:/.+)?|server-only|next-sanity/webhook|@/lib/(?!adapters(?:/|$)).+|@/emails/.+)$).+",
      message:
        "src/app/api/** may import only next/*, server-only, next-sanity/webhook, @/lib/** (adapters via @/lib/container) and @/emails/**.",
    },
  ],
};

/** @param {...{paths: unknown[], patterns: unknown[]}} sets */
function restrict(...sets) {
  return [
    "error",
    {
      paths: sets.flatMap((s) => s.paths),
      patterns: sets.flatMap((s) => s.patterns),
    },
  ];
}

const CODE = "**/*.{js,mjs,cjs,ts,mts,tsx,jsx}";
const STUDIO_FILES = ["src/sanity/**", "src/app/(studio)/**", "sanity.config.ts", "sanity.cli.ts", "scripts/seed-core-services.ts"];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    name: "ten/boundaries/default",
    files: [CODE],
    rules: { "no-restricted-imports": restrict(noImageOptimisation, noStandaloneSanityClient, noStudioCode) },
  },
  {
    name: "ten/boundaries/studio",
    files: STUDIO_FILES,
    rules: { "no-restricted-imports": restrict(noImageOptimisation, noStandaloneSanityClient, noServerInBrowser) },
  },
  {
    name: "ten/boundaries/app-routes",
    files: ["src/app/**"],
    ignores: ["src/app/(studio)/**", "src/app/api/**"],
    rules: {
      "no-restricted-imports": restrict(noImageOptimisation, noStandaloneSanityClient, noStudioCode, noDirectAdapters),
    },
  },
  {
    name: "ten/boundaries/api",
    files: ["src/app/api/**"],
    rules: { "no-restricted-imports": restrict(apiAllowlist) },
  },
  {
    name: "ten/boundaries/components",
    files: ["src/components/**"],
    rules: {
      "no-restricted-imports": restrict(noImageOptimisation, noStandaloneSanityClient, noStudioCode, componentBoundary),
    },
  },
  {
    name: "ten/boundaries/domain",
    files: ["src/lib/domain/**", "src/lib/ports/**"],
    rules: {
      "no-restricted-imports": restrict(noImageOptimisation, noStandaloneSanityClient, noStudioCode, pureDomain),
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generated reports
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    ".lighthouseci/**",
    // Local scratch files (also in .gitignore)
    ".tmp-*",
    ".tmp-*/**",
  ]),
]);

export default eslintConfig;
