import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/urls";

// docs/06 4: everything public is crawlable. The Studio and the API routes are not content.
// BLOCK_INDEXING=true (review deployments on a temporary URL) disallows everything and omits the
// sitemap. next.config.ts adds the matching X-Robots-Tag header.
export default function robots(): MetadataRoute.Robots {
  if (process.env.BLOCK_INDEXING === "true") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/studio", "/api"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
