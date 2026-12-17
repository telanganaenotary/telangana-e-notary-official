// ROOT LAYOUT #2: Studio only (structure.md §1). No site chrome, no site CSS or fonts, and
// NO analytics: the editor's Sanity session must never share a page with third-party scripts
// (docs/01 ADR-05, docs/04 §10.2). Navigating between the two root layouts is a full page load.

export default function StudioRootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
