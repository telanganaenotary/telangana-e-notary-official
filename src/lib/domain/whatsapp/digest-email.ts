import { whatsapp } from "@/content/en/whatsapp";
import { sanitizeText, toEmailSubject } from "@/lib/domain/enquiry/sanitize";
import { fillTemplate } from "@/lib/i18n/fill-template";
import type { WhatsAppDictionary } from "@/lib/i18n/types";
import type { AdminWaDigestEmailData } from "@/lib/ports/notification-gateway";

// The admin digest email for buffered WhatsApp messages (docs/04 A8.5). Pure. Plain text plus a small
// HTML version: no images, no remote assets, no attachments, so each email stays a few KB.

export interface RenderedEmail {
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

const IST = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** "26 Dec 2026, 9:20 am IST". */
export function formatIst(epochMs: number): string {
  const date = new Date(epochMs);
  return Number.isNaN(date.getTime()) ? "time unknown" : `${IST.format(date)} IST`;
}

const ESCAPES: Readonly<Record<string, string>> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, (ch) => ESCAPES[ch] ?? ch);

/** Longest text per message in the email, in characters. */
const MAX_MESSAGE_CHARS = 1000;

export function renderWhatsAppDigestEmail(data: AdminWaDigestEmailData, copy: WhatsAppDictionary["digest"] = whatsapp.digest): RenderedEmail {
  const name = sanitizeText(data.contactName).slice(0, 80);
  const phone = data.phoneDisplay ? sanitizeText(data.phoneDisplay).slice(0, 40) : "";
  const messages = data.messages.map((m) => ({
    at: formatIst(m.at),
    text: sanitizeText(m.text, { multiline: true }).slice(0, MAX_MESSAGE_CHARS) || "(empty)",
  }));
  const count = messages.length + Math.max(0, data.dropped);

  const subject = toEmailSubject(fillTemplate(copy.subjectTemplate, { count, sender: name || phone || copy.fallbackSender }));
  const nameValue = name || copy.nameMissing;
  const phoneValue = phone || copy.phoneHidden;
  const dropped = data.dropped > 0 ? fillTemplate(copy.droppedTemplate, { count: data.dropped }) : "";

  const text = [
    copy.intro,
    "",
    `${copy.nameLabel}: ${nameValue}`,
    `${copy.phoneLabel}: ${phoneValue}`,
    "",
    `${copy.messagesHeading}:`,
    ...messages.flatMap((m, i) => [`${i + 1}. ${m.at}`, ...m.text.split("\n").map((line) => `   ${line}`)]),
    ...(dropped ? ["", dropped] : []),
    "",
    copy.replyReminder,
    copy.mediaNote,
    "",
    copy.nonAffiliation,
    "",
  ].join("\n");

  const p = (content: string) => `<p style="margin:0 0 12px">${content}</p>`;
  const html = [
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#111">`,
    p(escapeHtml(copy.intro)),
    p(`<strong>${escapeHtml(copy.nameLabel)}:</strong> ${escapeHtml(nameValue)}<br><strong>${escapeHtml(copy.phoneLabel)}:</strong> ${escapeHtml(phoneValue)}`),
    p(`<strong>${escapeHtml(copy.messagesHeading)}</strong>`),
    `<ol style="margin:0 0 12px;padding-left:20px">`,
    ...messages.map(
      (m) => `<li style="margin:0 0 8px"><span style="color:#555">${escapeHtml(m.at)}</span><br>${escapeHtml(m.text).replace(/\n/g, "<br>")}</li>`,
    ),
    `</ol>`,
    ...(dropped ? [p(escapeHtml(dropped))] : []),
    p(escapeHtml(copy.replyReminder)),
    p(`<span style="color:#555">${escapeHtml(copy.mediaNote)} ${escapeHtml(copy.nonAffiliation)}</span>`),
    `</div>`,
  ].join("");

  return { subject, text, html };
}
