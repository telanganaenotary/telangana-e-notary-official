import type { ReactNode } from "react";

// JSON-LD (docs/06). The ONLY file allowed to use dangerouslySetInnerHTML (tech.md A6). "<" is
// escaped as \u003c, so a value containing "</script>" cannot close the tag. JSON.stringify
// already escapes quotes and backslashes; U+2028/2029 are valid inside a JSON string in a script.

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function JsonLd({ data }: { data: Record<string, unknown> | readonly Record<string, unknown>[] }): ReactNode {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
