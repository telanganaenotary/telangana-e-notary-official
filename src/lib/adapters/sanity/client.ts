import "server-only";
import { createClient } from "next-sanity";
import { SANITY_API_VERSION, dataset, isSanityConfigured, projectId } from "@/sanity/env";

// Read-only website client (docs/04 A2.2). Anonymous: the dataset is public and holds public
// content only, so there is deliberately no token option. Never use the CDN (stale reads after a
// webhook) and never read drafts. No live mode or visual editing in Phase 1.
//
// createClient throws on an empty projectId, which would crash every import of this module when
// Sanity is unconfigured. A syntactically valid placeholder keeps the import safe; the repository
// checks `isSanityConfigured` and serves the static fallback without calling this client.
export const readClient = createClient({
  projectId: isSanityConfigured ? projectId : "unconfigured",
  dataset,
  apiVersion: SANITY_API_VERSION,
  useCdn: false,
  perspective: "published",
  stega: false,
  requestTagPrefix: "web",
});
