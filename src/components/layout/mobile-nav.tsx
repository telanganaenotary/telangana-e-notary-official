"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { NavLink } from "@/lib/i18n/types";
import { ButtonLink } from "@/components/ui/button";
import { CloseIcon, MenuIcon } from "@/components/ui/icons";
import { Container } from "./container";

// Mobile menu below lg (disclosure pattern: button + aria-expanded + aria-controls).
// Client island because the menu must close after a client-side navigation: the open state is
// stored as "open for this pathname", so a route change closes it without an effect.
// Esc closes it and returns focus to the button.

interface MobileNavProps {
  menuLabel: string;
  navLabel: string;
  links: readonly NavLink[];
  cta: NavLink;
  className?: string;
}

export function MobileNav({ menuLabel, navLabel, links, cta, className }: MobileNavProps) {
  const pathname = usePathname();
  const [openFor, setOpenFor] = useState<string | null>(null);
  const open = openFor === pathname;
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const close = () => setOpenFor(null);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      close();
      buttonRef.current?.focus();
    }
  };

  return (
    <div className={className} onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpenFor(open ? null : pathname)}
        aria-label={menuLabel}
        className="-mr-1.5 inline-flex size-11 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/10 focus-visible:outline-teal-300"
      >
        {open ? <CloseIcon className="size-6" /> : <MenuIcon className="size-6" />}
      </button>
      {/* Dark navy frosted drawer (docs/11 A11), capped to the screen under the 64 px header and
          scrollable, so every link and the CTA are reachable on a short landscape phone
          (PAGE_PLAN-09 F4). Near-opaque: a blur inside the header's own backdrop would not see the
          page below it. */}
      <nav id={panelId} aria-label={navLabel} hidden={!open} className="nav-panel absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-y border-white/10 bg-navy-950/[0.97] shadow-2xl shadow-navy-950/60">
        <Container className="py-3">
          <ul className="flex flex-col gap-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={close}
                  className="-mx-3 flex min-h-12 items-center rounded-lg px-3 text-body-lg font-semibold text-navy-100 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-teal-300"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <ButtonLink href={cta.href} onClick={close} className="mt-3 mb-1 w-full shadow-md shadow-teal-700/25 focus-visible:outline-teal-300">
            {cta.label}
          </ButtonLink>
        </Container>
      </nav>
    </div>
  );
}
