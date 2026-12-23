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
        className="inline-flex min-h-12 min-w-12 items-center gap-2 rounded-control border border-border-control px-3 font-semibold text-text"
      >
        {open ? <CloseIcon /> : <MenuIcon />}
        <span>{menuLabel}</span>
      </button>
      {/* Capped to the screen under the 64 px header and scrollable, so every link and the CTA are
          reachable on a short landscape phone (PAGE_PLAN-09 F4). */}
      <nav id={panelId} aria-label={navLabel} hidden={!open} className="nav-panel absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-b border-border-subtle bg-white shadow-card">
        <Container className="py-4">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={close} className="flex min-h-12 items-center font-semibold text-text underline-offset-4 hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <ButtonLink href={cta.href} onClick={close} className="btn-ink mt-3 w-full">
            {cta.label}
          </ButtonLink>
        </Container>
      </nav>
    </div>
  );
}
