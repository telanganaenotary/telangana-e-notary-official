import { NextStudio } from "next-sanity/studio";
import config from "../../../../../sanity.config";
import { STUDIO_NOT_CONFIGURED } from "@/sanity/constants";
import { isSanityConfigured } from "@/sanity/env";

// Embedded Studio. NO `dynamic` export: Sanity's guide uses dynamic = 'force-static', which
// Cache Components removed (tech.md §1 note 4). The page reads no request data, so it
// prerenders as a static shell; the Studio routes client-side from there.
export { metadata, viewport } from "next-sanity/studio";

export default function StudioPage() {
  if (!isSanityConfigured) {
    return (
      <main style={{ fontFamily: "system-ui, sans-serif", maxWidth: 640, margin: "4rem auto", padding: "0 1rem", lineHeight: 1.5 }}>
        <h1>{STUDIO_NOT_CONFIGURED.title}</h1>
        <p>{STUDIO_NOT_CONFIGURED.body}</p>
      </main>
    );
  }
  return <NextStudio config={config} />;
}
