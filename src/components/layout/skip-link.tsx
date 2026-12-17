// "Skip to main content" (WCAG 2.4.1). Must be the first focusable element in <body>.
// Targets <main id="main" tabIndex={-1}> rendered by the root layout.

export const MAIN_ID = "main";

export function SkipLink({ label }: { label: string }) {
  return (
    <a
      href={`#${MAIN_ID}`}
      className="sr-only rounded-control bg-teal-700 px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
    >
      {label}
    </a>
  );
}
