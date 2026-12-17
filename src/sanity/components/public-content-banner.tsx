import type { ObjectInputProps } from "sanity";
import { PUBLIC_CONTENT_NOTICE } from "../constants";

// Document-level input wrapper for coreService: shows the public-content reminder above the
// form on every document (docs/03 §2.4), then renders Sanity's default form.
// Inline styles only: the Studio ships no site CSS. amber-800 on amber-50 = 6.84:1.

export function PublicContentBanner(props: ObjectInputProps) {
  return (
    <div style={{ display: "grid", gap: "1.25rem" }}>
      <div
        role="note"
        style={{
          background: "#FFFBEB",
          color: "#92400E",
          borderLeft: "4px solid #D97706",
          borderRadius: 6,
          padding: "0.75rem 1rem",
          fontWeight: 600,
          lineHeight: 1.5,
        }}
      >
        {PUBLIC_CONTENT_NOTICE}
      </div>
      {props.renderDefault(props)}
    </div>
  );
}
