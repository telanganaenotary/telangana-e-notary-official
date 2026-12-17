import { defineCliConfig } from "sanity/cli";
import { dataset, projectId } from "./src/sanity/env";

// Sanity CLI config: `sanity cors`, `sanity schema extract`, and Day 4 seeding with
// `npx sanity exec scripts/seed-core-services.ts --with-user-token` (no stored token).
export default defineCliConfig({
  api: { projectId, dataset },
});
