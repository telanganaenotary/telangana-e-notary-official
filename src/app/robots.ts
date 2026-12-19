import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/urls";

// docs/06 4: everything public is crawlable. The Studio and the API routes are not content.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/studio", "/api"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}