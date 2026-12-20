import type { NextConfig } from "next";
import { unknownParamRedirects } from "./src/lib/seo/unknown-param-redirects";

// Static headers and redirects only: no proxy.ts / middleware.ts (tech.md §8, Hobby budget).
// Spec: docs/04 §5. For the same header key, the LAST matching rule wins, so Studio rules
// come after the public rule, and the /studio rule comes after the studio-host rule.

const isDev = process.env.NODE_ENV === "development";

// Review deployments (temporary Vercel URL shared with the client): set BLOCK_INDEXING=true in the
// Vercel project env, redeploy, and every response carries X-Robots-Tag noindex. Remove the variable
// when the real domain goes live. src/app/robots.ts reads the same variable.
const blockIndexing = process.env.BLOCK_INDEXING === "true";

const APEX_HOST = "telanganaenotary.com";
const WWW_HOST = "www.telanganaenotary.com";
const STUDIO_HOST = "studio.telanganaenotary.com";

// GA4 without Ads features (Google Signals and ad features are off).
const GA_SCRIPT = "https://www.googletagmanager.com";
const GA_HOSTS =
  "https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com";

const publicCsp = [
  "default-src 'self'",
  // Static pages carry the inline RSC payload and the GA4 consent-default script.
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com ${GA_SCRIPT}${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${GA_HOSTS}`,
  "font-src 'self'",
  `connect-src 'self' https://challenges.cloudflare.com ${GA_HOSTS} https://*.google.com`,
  "frame-src https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

// No analytics hosts on the Studio origin.
const studioCsp = [
  "default-src 'self'",
  // Add 'unsafe-eval' in production ONLY if a Studio CSP violation proves it is needed.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'", // styled-components
  "img-src 'self' data: blob: https://cdn.sanity.io https://lh3.googleusercontent.com https://avatars.githubusercontent.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.api.sanity.io wss://*.api.sanity.io https://api.sanity.io",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://api.sanity.io",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const commonHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Frame-Options", value: "DENY" },
];

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    // Two root layouts ((site) and (studio)) leave no shared 404 layout (docs/01 A14).
    globalNotFound: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  // 0 Vercel image-optimisation transforms (tech.md §8).
  images: { unoptimized: true },

  headers: async () => [
    { source: "/:path*", headers: commonHeaders },
    { source: "/((?!studio).*)", headers: [{ key: "Content-Security-Policy", value: publicCsp }] },
    // Must precede the studio-host, /studio and /api rules (last match wins for the same key).
    ...(blockIndexing
      ? [
          {
            source: "/:path*",
            headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
          },
        ]
      : []),
    // Studio host: noindex on every path. Must precede the /studio rule below so that /studio keeps
    // the stricter "noindex, nofollow, noarchive" (last match wins).
    {
      source: "/:path*",
      has: [{ type: "host", value: STUDIO_HOST }],
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    },
    {
      source: "/studio/:path*",
      headers: [
        { key: "Content-Security-Policy", value: studioCsp },
        { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        { key: "Cache-Control", value: "private, no-store" },
      ],
    },
    {
      source: "/api/:path*",
      headers: [
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "Cache-Control", value: "no-store" },
      ],
    },
  ],

  redirects: async () => [
    // ADR-05: Studio lives only on the studio host.
    {
      source: "/studio/:path*",
      has: [{ type: "host", value: APEX_HOST }],
      destination: `https://${STUDIO_HOST}/studio/:path*`,
      permanent: true,
    },
    // The owner can open the studio host root directly. Must precede the catch-all below.
    {
      source: "/",
      has: [{ type: "host", value: STUDIO_HOST }],
      destination: `https://${STUDIO_HOST}/studio`,
      permanent: true,
    },
    {
      source: "/:path((?!studio|_next|favicon.ico|icon.svg).*)",
      has: [{ type: "host", value: STUDIO_HOST }],
      destination: `https://${APEX_HOST}/:path`,
      permanent: true,
    },
    {
      source: "/:path*",
      has: [{ type: "host", value: WWW_HOST }],
      destination: `https://${APEX_HOST}/:path*`,
      permanent: true,
    },
    // Unknown dynamic params never reach a function (docs/06 §4.1). Generated from the same
    // constants as generateStaticParams: SERVICE_KEYS, catalogue kinds/categories, MeeSeva departments.
    ...unknownParamRedirects(),
  ],
};

export default nextConfig;
