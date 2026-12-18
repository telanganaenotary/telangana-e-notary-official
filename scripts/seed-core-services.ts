import { getCliClient } from "sanity/cli";
import { SERVICES_FALLBACK } from "../src/data/services-fallback";
import { buildCoreServiceSeedDocuments } from "../src/sanity/seed-documents";
import { SANITY_API_VERSION } from "../src/sanity/env";

// Seeds the 8 coreService documents from SERVICES_FALLBACK (docs/03 A3 rule 2, tracker T4.16).
//
//   npx sanity exec scripts/seed-core-services.ts --with-user-token
//
// Uses the developer's own CLI login (no stored token, tech.md A5). `createIfNotExists` means a
// re-run never overwrites owner edits. Targets the dataset in sanity.cli.ts (NEXT_PUBLIC_SANITY_DATASET).
// Relative imports only: `sanity exec` does not resolve tsconfig path aliases.

async function main(): Promise<void> {
  const client = getCliClient({ apiVersion: SANITY_API_VERSION });
  const { projectId, dataset } = client.config();
  const documents = buildCoreServiceSeedDocuments(SERVICES_FALLBACK);

  const transaction = client.transaction();
  for (const document of documents) transaction.createIfNotExists(document);
  const result = await transaction.commit();

  const created = result.results.filter((r) => r.operation === "create").length;
  console.warn(
    `seed-core-services: ${projectId}/${dataset}: ${created} created, ${documents.length - created} already existed (left unchanged).`,
  );
}

main().catch((error: unknown) => {
  console.error(`seed-core-services: failed (${error instanceof Error ? error.message : "unknown error"})`);
  process.exitCode = 1;
});
