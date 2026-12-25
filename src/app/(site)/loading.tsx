import { Seal } from "@/components/ui/seal";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";

// Route navigation loader for every public route (src/styles/motion-and-loader.css, part 3, imported
// by globals.css).
// Server Component with pure CSS animation: no "use client", 0 bytes of client bundle.
//
// It lives in (site), not in src/app: this app has two root layouts ((site) and (studio)), so a
// loading.tsx in src/app would sit above both <html> roots and also wrap the Studio.
//
// The frosted backdrop fades in after 120 ms (fast navigations never flash) and lets clicks through,
// so the header stays usable and a navigation can be interrupted. Under reduced motion the seal and
// ring are static.

export default function Loading() {
  const label = getDictionary(DEFAULT_LOCALE).common.pageLoading;
  return (
    <div role="status" aria-live="polite" className="route-loader">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="route-loader-overlay">
        <div className="route-loader-medallion">
          <span className="route-loader-ring" />
          <Seal className="route-loader-seal" />
        </div>
      </div>
    </div>
  );
}
