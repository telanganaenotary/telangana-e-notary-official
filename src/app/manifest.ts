import type { MetadataRoute } from "next";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { BACKGROUND_COLOR, THEME_COLOR } from "@/lib/seo/theme";

// Web app manifest. The icon is the static seal in public/brand (no image generation, tech.md A6).
// A 180x180 PNG for iOS comes with the brand assets (T9.45).
export default function manifest(): MetadataRoute.Manifest {
  const { common, home } = getDictionary(DEFAULT_LOCALE);
  return {
    name: common.meta.applicationName,
    short_name: common.meta.shortName,
    description: home.meta.description,
    lang: "en-IN",
    start_url: "/",
    display: "browser",
    theme_color: THEME_COLOR,
    background_color: BACKGROUND_COLOR,
    icons: [{ src: "/brand/logo-mark.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}