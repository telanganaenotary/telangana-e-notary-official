#!/usr/bin/env node
// Public-content check (docs/03 A2.5, docs/04 A11, tracker T4.18).
// The Sanity datasets are public, so they may hold nothing except `coreService` documents. This asks
// each dataset, anonymously, how many other documents exist, and fails unless both answer 0.
//
//   node scripts/check-public-content.mjs
//
// Project ID: NEXT_PUBLIC_SANITY_PROJECT_ID from the environment, else from .env.local.
// When it is unset the check is SKIPPED with a message and exits 0, so local and CI runs stay green
// until the Sanity project exists (T4.14). Exit 1 means a dataset holds other documents, could not
// be queried, or the project ID is malformed.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATASETS = ["production", "development"];
const TIMEOUT_MS = 10_000;

// Must stay equal to the result of docs/03 A2.5 "CI public-content check".
const QUERY =
  'count(*[!(_type in ["coreService"]) && !(_id in path("_.**")) && !(_id in path("drafts.**"))])';

function fromDotEnvLocal(name) {
  const file = join(ROOT, ".env.local");
  if (!existsSync(file)) return undefined;
  for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1 || line.slice(0, eq).trim() !== name) continue;
    return line.slice(eq + 1).trim().replace(/^(['"])(.*)\1$/, "$2") || undefined;
  }
  return undefined;
}

/** The API version is the single constant in src/sanity/env.ts. Read it so the two cannot drift. */
function apiVersion() {
  const text = readFileSync(join(ROOT, "src", "sanity", "env.ts"), "utf8");
  const match = /SANITY_API_VERSION\s*=\s*["'](\d{4}-\d{2}-\d{2})["']/.exec(text);
  if (!match) throw new Error("Could not read SANITY_API_VERSION from src/sanity/env.ts");
  return match[1];
}

async function countOtherDocuments(projectId, dataset, version) {
  const url = new URL(`https://${projectId}.api.sanity.io/v${version}/data/query/${dataset}`);
  url.searchParams.set("query", QUERY);
  url.searchParams.set("perspective", "published");
  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { accept: "application/json" } });
  } catch (error) {
    return { ok: false, reason: `request failed (${error instanceof Error ? error.name : "error"})` };
  }
  if (!response.ok) return { ok: false, reason: `HTTP ${response.status}` };
  const json = await response.json().catch(() => null);
  const result = json && typeof json === "object" ? json.result : undefined;
  if (typeof result !== "number") return { ok: false, reason: "unexpected response" };
  return { ok: true, count: result };
}

async function main() {
  const projectId = (process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || fromDotEnvLocal("NEXT_PUBLIC_SANITY_PROJECT_ID") || "").trim();
  if (!projectId) {
    console.log(
      "check-public-content: SKIPPED. NEXT_PUBLIC_SANITY_PROJECT_ID is not set (environment or .env.local). " +
        "Set it once the Sanity project exists (T4.14); until then there is nothing to check.",
    );
    return 0;
  }
  if (!/^[a-z0-9-]+$/.test(projectId)) {
    console.error("check-public-content: NEXT_PUBLIC_SANITY_PROJECT_ID is not a valid Sanity project ID.");
    return 1;
  }

  const version = apiVersion();
  let failed = false;
  for (const dataset of DATASETS) {
    const result = await countOtherDocuments(projectId, dataset, version);
    if (!result.ok) {
      console.error(`  FAIL ${dataset}: could not be checked: ${result.reason}`);
      failed = true;
    } else if (result.count !== 0) {
      console.error(`  FAIL ${dataset}: ${result.count} document(s) other than coreService are publicly readable`);
      failed = true;
    } else {
      console.log(`  ok   ${dataset}: only coreService documents`);
    }
  }

  if (failed) {
    console.error("check-public-content: FAILED. Both public datasets must hold only coreService documents (tech.md A6).");
    return 1;
  }
  console.log("check-public-content: OK");
  return 0;
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error) => {
    console.error(`check-public-content: ${error instanceof Error ? error.message : "unexpected error"}`);
    process.exitCode = 1;
  },
);
