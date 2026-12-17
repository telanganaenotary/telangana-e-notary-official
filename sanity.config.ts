"use client";

// Embedded Studio config (structure.md §1, docs/03 §2.4). Served only at
// https://studio.telanganaenotary.com/studio (ADR-05). Bundled into the browser: no secrets,
// no server-only modules, no adapters (eslint ten/boundaries/studio).

import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { guardedActions, guardedNewDocumentOptions } from "./src/sanity/actions/guarded-actions";
import { SANITY_API_VERSION, dataset, projectId } from "./src/sanity/env";
import { schemaTypes } from "./src/sanity/schemaTypes";
import { structure } from "./src/sanity/structure";

export default defineConfig({
  name: "default",
  title: "Telangana eNotary",
  basePath: "/studio",
  projectId,
  dataset,
  schema: { types: schemaTypes },
  plugins: [
    structureTool({ structure }),
    // GROQ playground in development only (docs/03 §2.4).
    ...(process.env.NODE_ENV === "development" ? [visionTool({ defaultApiVersion: SANITY_API_VERSION })] : []),
  ],
  document: {
    actions: guardedActions,
    newDocumentOptions: guardedNewDocumentOptions,
  },
});
