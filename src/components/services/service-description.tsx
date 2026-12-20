import { PortableText, type PortableTextComponents } from "next-sanity";
import type { CoreServiceContent } from "@/lib/domain/services/content-schema";

// ServiceDescription (docs/03 §3). Renders the CMS Portable Text with plain React elements only:
// the schema allows no links, images or annotations (markDefs is always empty), strong and em
// marks, h3 and normal styles, and bullet or numbered lists. No custom HTML serialisers and no raw
// HTML injection. Block types outside the schema fall back to the library defaults,
// which log a warning and render nothing harmful.

const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p className="mt-3 max-w-prose first:mt-0">{children}</p>,
    h3: ({ children }) => <h3 className="mt-6 mb-2 text-h3 font-semibold text-text first:mt-0">{children}</h3>,
  },
  list: {
    bullet: ({ children }) => <ul className="mt-3 list-disc space-y-1 pl-6">{children}</ul>,
    number: ({ children }) => <ol className="mt-3 list-decimal space-y-1 pl-6">{children}</ol>,
  },
};

export function ServiceDescription({ value }: { value: CoreServiceContent["description"] }) {
  if (value.length === 0) return null;
  return (
    <div className="text-text-secondary">
      <PortableText value={value} components={components} />
    </div>
  );
}
