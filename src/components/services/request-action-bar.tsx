import { ArrowRightIcon } from "@/components/ui/icons";
import { CTA_PRIMARY } from "@/components/layout/page-classes";

// Mobile action bar of a service page (docs/02 §4.3). Server Component, no JS: CSS scroll timelines
// in src/styles/pages.css show it after the first screen and hide it once the request section
// (`.action-target`, inside the same `.action-scope`) comes into view, so it never covers a form
// control. Below lg only, and only where `timeline-scope` is supported; elsewhere it is not shown and
// the hero and fee-panel buttons lead to the form. The link repeats the hero CTA, so keyboard users
// meet the same destination they already passed.

export function RequestActionBar({ label }: { label: string }) {
  return (
    <div className="action-bar">
      <div className="action-bar-panel">
        <a href="#request" className={`${CTA_PRIMARY} group w-full`}>
          {label}
          <ArrowRightIcon className="size-5 transition-transform duration-300 motion-safe:group-hover:translate-x-1" />
        </a>
      </div>
    </div>
  );
}
