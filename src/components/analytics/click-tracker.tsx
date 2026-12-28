"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics/track";
import type { CLICK_AREAS, SOCIAL_NETWORKS } from "@/lib/analytics/events";

// One delegated click listener for the existing links and buttons (docs/04 A10.2). It adds no markup
// and changes no behaviour: it only reads the clicked element and calls track(). It never sends a
// phone number, an email address, a query string or a hash. Outbound links other than the social
// profiles are left to GA4 Enhanced Measurement (outbound clicks), so they are not counted twice.
// Submit buttons are skipped: the enquiry form reports `enquiry_submit_attempted` itself.

type Area = (typeof CLICK_AREAS)[number];
type Network = (typeof SOCIAL_NETWORKS)[number];

const SOCIAL_HOSTS: Record<string, Network> = {
  "facebook.com": "facebook",
  "fb.com": "facebook",
  "instagram.com": "instagram",
};

export function areaOf(el: Element): Area {
  if (el.closest("dialog, [role='dialog'], [role='alertdialog']")) return "dialog";
  if (el.closest("form")) return "form";
  if (el.closest("main")) return "main";
  if (el.closest("header")) return "header";
  if (el.closest("footer")) return "footer";
  return "main";
}

export function socialNetworkOf(hostname: string): Network | undefined {
  const host = hostname.toLowerCase().replace(/^(www|m)\./, "");
  return SOCIAL_HOSTS[host];
}

/**
 * A button label as a slug of letters and hyphens ("Send enquiry" -> "send-enquiry"). Returns ""
 * (which the event sanitiser drops) when the label holds a digit or "@", is not in Latin letters,
 * or is longer than 40 characters, so no number, reference or address can pass.
 */
export function labelSlug(text: string): string {
  const trimmed = text.replace(/\s+/g, " ").trim();
  if (!trimmed || /[\d@]/.test(trimmed)) return "";
  const slug = trimmed
    .toLowerCase()
    .replace(/[^a-z]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug.length <= 40 ? slug : "";
}

export function handleClick(event: MouseEvent): void {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const anchor = target.closest("a[href]");
  if (anchor instanceof HTMLAnchorElement) {
    const area = areaOf(anchor);
    const href = anchor.getAttribute("href") ?? "";
    if (/^tel:/i.test(href)) return track("phone_click", { area });
    if (/^mailto:/i.test(href)) return track("email_click", { area });
    if (href.startsWith("#")) return; // skip link, "on this page" anchors

    let url: URL;
    try {
      url = new URL(anchor.href);
    } catch {
      return;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") return;

    const network = socialNetworkOf(url.hostname);
    if (network) return track("social_click", { network, area });
    if (url.origin !== window.location.origin) return; // outbound: GA4 Enhanced Measurement
    if (url.pathname === window.location.pathname && url.hash) return; // same-page anchor

    const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;
    return track("link_click", { area, link_path: path });
  }

  const button = target.closest("button");
  if (!(button instanceof HTMLButtonElement) || button.type === "submit") return;
  const label = labelSlug(button.getAttribute("aria-label") || button.textContent || "");
  track("button_click", { area: areaOf(button), button_label: label });
}

export function ClickTracker() {
  useEffect(() => {
    // Capture phase, so a handler that stops propagation cannot hide the click.
    document.addEventListener("click", handleClick, { capture: true });
    return () => document.removeEventListener("click", handleClick, { capture: true });
  }, []);
  return null;
}
