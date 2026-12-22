// Renders the card art for four home service cards (owner request, 2026-12): e-bond-paper,
// notarise-now, document-drafting and affidavit. The scenes match the other four cards
// (public/media/services/*.svg): the same blue-grey desk gradient, top-left light, vignette, soft
// blurred shadows, paper gradients and teal accents. The stamp papers use a realistic colour security
// print (rose, lavender and sky guilloche, scalloped frame, value roundel).
//
// Run locally (Windows, needs Microsoft Edge for the Bahnschrift font and the WebP encoder):
//   node scripts/service-art/render-service-art.mjs
// Output: public/media/services/<key>.webp, 1600 x 800 (2:1 card frame, drawn on an 800 x 400 grid
// at 2x). Text is rasterised here so every phone shows the same lettering.
//
// Artwork limits (docs/11 D8, §10.3, §10.4; product.md guardrail 1): no emblem or lion capital, no
// Hindi/Telugu script, no "INDIA", "BHARAT", "Government", "Revenue", "Official" or "Authorised"
// wording, no serials, barcodes or QR codes, no legible body text (placeholder lines only), and the
// ink stamp text is from the approved list ("DRAFT PREPARED", owner to confirm).

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const W = 800;
const H = 400;
const NAVY = "#0F2942";
const MAGENTA = "#B5145B";
const VIOLET = "#6B4FB8";
const SKY = "#3E8FD0";
const FONT = `font-family="Bahnschrift, 'Arial Narrow', sans-serif" font-weight="700" style="font-variation-settings:'wdth' 75,'wght' 700"`;

let uid = 0;
const nid = (p) => `${p}${++uid}`;
const r1 = (n) => Math.round(n * 10) / 10;

function text(x, y, str, size, { fill = NAVY, spacing = 0, anchor = "middle", width, opacity = 1, extra = "" } = {}) {
  const fit = width ? ` textLength="${r1(width)}" lengthAdjust="spacingAndGlyphs"` : "";
  return `<text x="${r1(x)}" y="${r1(y)}" font-size="${r1(size)}" text-anchor="${anchor}" letter-spacing="${spacing}" fill="${fill}" opacity="${opacity}"${fit} ${FONT} ${extra}>${str}</text>`;
}

// ---------------------------------------------------------------------------------------------
// Shared defs: copied from the existing card scenes so all eight read as one set.
// ---------------------------------------------------------------------------------------------
const DEFS = `<defs>
  <style>
    .w{fill:none;stroke:${NAVY};stroke-opacity:.16;stroke-width:3;stroke-linecap:round;stroke-dasharray:15 4 26 4 9 4 21 4 17 4 31 4 12 4 24 4}
    .w2{stroke-dashoffset:11}.w3{stroke-dashoffset:27}.w4{stroke-dashoffset:40}
  </style>
  <linearGradient id="desk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4F7FB"/><stop offset="1" stop-color="#DCE5EF"/></linearGradient>
  <radialGradient id="light" cx=".18" cy=".05" r=".95"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".85"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
  <radialGradient id="vignette" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="${NAVY}" stop-opacity="0"/><stop offset="1" stop-color="${NAVY}" stop-opacity=".1"/></radialGradient>
  <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F1F4F8"/></linearGradient>
  <linearGradient id="spPaper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFEFB"/><stop offset="1" stop-color="#F3F1EC"/></linearGradient>
  <linearGradient id="spBand" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="#B9DDF6"/><stop offset=".3" stop-color="#F7C3DD"/><stop offset=".55" stop-color="#FBD9E6"/><stop offset=".78" stop-color="#E4CFF4"/><stop offset="1" stop-color="#B7D8F4"/></linearGradient>
  <radialGradient id="spGlow" cx=".5" cy=".45" r=".5"><stop offset="0" stop-color="#FFF3F8"/><stop offset="1" stop-color="#FFF3F8" stop-opacity="0"/></radialGradient>
  <linearGradient id="manila" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7E8C8"/><stop offset="1" stop-color="#E9D2A4"/></linearGradient>
  <linearGradient id="manila2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F1DDB3"/><stop offset="1" stop-color="#E0C48E"/></linearGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8FAFC"/><stop offset=".45" stop-color="#94A3B8"/><stop offset=".7" stop-color="#E2E8F0"/><stop offset="1" stop-color="#64748B"/></linearGradient>
  <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6E3B4"/><stop offset=".5" stop-color="#C99A4B"/><stop offset="1" stop-color="#8E6526"/></linearGradient>
  <linearGradient id="teal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0F766E"/><stop offset="1" stop-color="#115E59"/></linearGradient>
  <linearGradient id="penBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B4D74"/><stop offset=".45" stop-color="#173A5E"/><stop offset="1" stop-color="#0A1C2E"/></linearGradient>
  <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0A1C2E"/><stop offset=".35" stop-color="#24476E"/><stop offset=".6" stop-color="#173A5E"/><stop offset="1" stop-color="#0A1C2E"/></linearGradient>
  <linearGradient id="wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6B3E1F"/><stop offset=".35" stop-color="#A86B3C"/><stop offset=".6" stop-color="#8A5530"/><stop offset="1" stop-color="#5A3218"/></linearGradient>
  <linearGradient id="rubber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#334155"/><stop offset="1" stop-color="#0F172A"/></linearGradient>
  <linearGradient id="feather" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DCE4EE"/></linearGradient>
  <linearGradient id="plaque" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFDF7"/><stop offset="1" stop-color="#F3EEE2"/></linearGradient>
  <linearGradient id="navyFrame" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1F4670"/><stop offset="1" stop-color="#0A1C2E"/></linearGradient>
  <filter id="soft" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="tight" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2"/></filter>
  <filter id="ink" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter>
</defs>`;

/** Desk, light and vignette as in the other cards. `zoom` scales the props about (cx, cy) so they fill the frame like the other scenes. */
const frame = (body, { zoom = 1, cx = W / 2, cy = H / 2 } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${DEFS}` +
  `<rect width="${W}" height="${H}" fill="url(#desk)"/><rect width="${W}" height="${H}" fill="url(#light)"/>` +
  `<g transform="translate(${cx} ${cy}) scale(${zoom}) translate(${-cx} ${-cy})">${body}</g>` +
  `<rect width="${W}" height="${H}" fill="url(#vignette)"/></svg>`;

const at = (x, y, rot, inner) => `<g transform="translate(${x} ${y}) rotate(${rot})">${inner}</g>`;
const shadow = (w, h, rx = 4, o = 0.24) => `<rect width="${w}" height="${h}" rx="${rx}" fill="${NAVY}" opacity="${o}" filter="url(#soft)" transform="translate(7 12)"/>`;

// ---------------------------------------------------------------------------------------------
// Realistic non-judicial stamp paper (generic: no emblem, script, country name or serials).
// ---------------------------------------------------------------------------------------------
function guilloche(x, y, w, h, color, { lines = 12, waves = 5, amp = 0.42, opacity = 0.5, phase = 0, width = 0.45 } = {}) {
  let d = "";
  for (let k = 0; k < lines; k++) {
    const ph = phase + (k / lines) * Math.PI * 2;
    for (let i = 0; i <= 110; i++) {
      const t = i / 110;
      const py = y + h / 2 + Math.sin(t * waves * 2 * Math.PI + ph) * h * amp * (0.55 + 0.45 * Math.cos(t * 3 * Math.PI + ph));
      d += `${i ? "L" : "M"}${r1(x + t * w)} ${r1(py)}`;
    }
  }
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" opacity="${opacity}"/>`;
}

function rosette(cx, cy, r, color, { petals = 14, layers = 4, opacity = 0.6, width = 0.45 } = {}) {
  let d = "";
  for (let l = 0; l < layers; l++) {
    const ph = (l / layers) * ((Math.PI * 2) / petals);
    for (let i = 0; i <= 220; i++) {
      const t = (i / 220) * Math.PI * 2;
      const rr = r * (0.7 + 0.3 * Math.sin(petals * t + ph));
      d += `${i ? "L" : "M"}${r1(cx + rr * Math.cos(t))} ${r1(cy + rr * Math.sin(t))}`;
    }
  }
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" opacity="${opacity}"/>`;
}

/** Scalloped security frame along a rectangle. */
function scallops(x, y, w, h, step, color) {
  const n = Math.max(2, Math.round(w / step));
  const m = Math.max(2, Math.round(h / step));
  const sx = w / n;
  const sy = h / m;
  let d = `M${r1(x)} ${r1(y)}`;
  for (let i = 0; i < n; i++) d += `q${r1(sx / 2)} ${r1(-sx * 0.45)} ${r1(sx)} 0`;
  for (let i = 0; i < m; i++) d += `q${r1(sy * 0.45)} ${r1(sy / 2)} 0 ${r1(sy)}`;
  for (let i = 0; i < n; i++) d += `q${r1(-sx / 2)} ${r1(sx * 0.45)} ${r1(-sx)} 0`;
  for (let i = 0; i < m; i++) d += `q${r1(-sy * 0.45)} ${r1(-sy / 2)} 0 ${r1(-sy)}`;
  return `<path d="${d}Z" fill="none" stroke="${color}" stroke-width="1" opacity=".75"/>`;
}

function stampPaper(w, h, { title = [], titleSize = 15, value = "100", words = "ONE HUNDRED RUPEES", lines = true, signature = true } = {}) {
  const clip = nid("sp");
  const pad = w * 0.045;
  const bx = pad;
  const by = pad;
  const bw = w - pad * 2;
  const bh = h * 0.36;
  const cx = bx + bw / 2;
  const cy = by + bh * 0.4;
  const rr = bh * 0.23;
  const col = bw * 0.085;
  let s = shadow(w, h, 2);
  s += `<rect width="${w}" height="${h}" rx="2" fill="url(#spPaper)" stroke="#E2E8F0" stroke-width=".8"/>`;
  s += `<clipPath id="${clip}"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}"/></clipPath>`;
  s += `<g clip-path="url(#${clip})">`;
  s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="url(#spBand)"/>`;
  s += `<ellipse cx="${cx}" cy="${cy}" rx="${bw * 0.42}" ry="${bh * 0.42}" fill="url(#spGlow)"/>`;
  s += guilloche(bx, by, bw, bh, MAGENTA, { lines: 12, waves: 5, opacity: 0.42 });
  s += guilloche(bx, by, bw, bh, VIOLET, { lines: 9, waves: 8, opacity: 0.32, phase: 1.1 });
  s += guilloche(bx, by + bh * 0.62, bw, bh * 0.38, SKY, { lines: 6, waves: 11, opacity: 0.35, phase: 0.4 });
  // Side columns of micro-print (pattern only, no numerals).
  for (const sx of [bx + 2, bx + bw - col - 2]) {
    s += `<rect x="${r1(sx)}" y="${r1(by + 3)}" width="${r1(col)}" height="${r1(bh - 6)}" fill="#F3A9CB" opacity=".45"/>`;
    for (let yy = by + 6; yy < by + bh - 6; yy += bh / 7) {
      s += `<path d="M${r1(sx + 1.5)} ${r1(yy + bh / 16)}q${r1(col / 4)} ${r1(-bh / 16)} ${r1(col / 2 - 1.5)} 0t${r1(col / 2 - 1.5)} 0" fill="none" stroke="${MAGENTA}" stroke-width=".6" opacity=".7"/>`;
    }
  }
  s += rosette(bx + bw * 0.27, cy, rr * 0.95, MAGENTA, { petals: 11, opacity: 0.55 });
  s += rosette(bx + bw * 0.73, cy, rr * 0.95, VIOLET, { petals: 11, opacity: 0.5 });
  s += rosette(cx, cy, rr * 1.5, MAGENTA, { petals: 22, layers: 3, opacity: 0.4 });
  s += `</g>`;
  s += scallops(bx + 1.5, by + 1.5, bw - 3, bh - 3, bw / 18, VIOLET);
  s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="none" stroke="${VIOLET}" stroke-width=".8" opacity=".8"/>`;
  // Value roundel.
  s += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(rr)}" fill="#FFFFFF" fill-opacity=".9" stroke="${MAGENTA}" stroke-width="1.4"/>`;
  s += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(rr - 2.6)}" fill="none" stroke="${MAGENTA}" stroke-width=".6" stroke-dasharray="1.2 1.4"/>`;
  s += text(cx, cy + rr * 0.27, `\u20b9${value}`, rr * (value.length > 3 ? 0.6 : 0.74), { fill: MAGENTA });
  s += text(bx + bw * 0.12, by + bh * 0.2, `\u20b9${value}`, bh * 0.11, { fill: MAGENTA, anchor: "start", opacity: 0.9 });
  s += text(bx + bw * 0.88, by + bh * 0.2, `\u20b9${value}`, bh * 0.11, { fill: MAGENTA, anchor: "end", opacity: 0.9 });
  s += text(cx, by + bh * 0.755, words, bh * 0.07, { fill: MAGENTA, spacing: 0.6, width: bw * 0.46 });
  s += text(cx, by + bh * 0.935, "NON-JUDICIAL", bh * 0.12, { fill: MAGENTA, spacing: 0.8, width: bw * 0.58 });
  // Body.
  let y = by + bh + h * 0.07;
  title.forEach((line, i) => {
    s += text(w / 2, y + titleSize * 0.8 + i * titleSize * 1.05, line, titleSize, { width: Math.min(bw * 0.86, line.length * titleSize * 0.5) });
  });
  if (title.length) {
    y += title.length * titleSize * 1.05 + 5;
    s += `<path d="M${r1(w * 0.3)} ${r1(y)}H${r1(w * 0.7)}" stroke="${NAVY}" stroke-opacity=".55" stroke-width="1"/>`;
    y += 8;
  }
  if (lines) {
    const cls = ["w", "w w2", "w w3", "w w4"];
    let i = 0;
    for (let ly = y + 6; ly < h - (signature ? 34 : 14); ly += 10) {
      const lw = [0.82, 0.9, 0.86, 0.6, 0.88, 0.74][i % 6] ?? 0.8;
      s += `<path class="${cls[i % 4]}" d="M${r1(pad * 2.2)} ${r1(ly)}H${r1(pad * 2.2 + (w - pad * 4.4) * lw)}"/>`;
      i++;
    }
  }
  if (signature) {
    const sx = w * 0.6;
    const sy = h - 20;
    s += `<path d="M${r1(sx - 4)} ${r1(sy + 6)}H${r1(w - pad * 2)}" stroke="${NAVY}" stroke-opacity=".3" stroke-width=".8"/>`;
    s += `<path d="M${r1(sx)} ${r1(sy + 2)}c4-12 10-14 9-5s-5 10 1 3 8-11 10-5-2 8 4 3 6-6 10-3 5 2 9-2" fill="none" stroke="#173A5E" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return s;
}

// ---------------------------------------------------------------------------------------------
// Props, in the same rendering as the existing scenes.
// ---------------------------------------------------------------------------------------------
/** Fountain pen; nib at the local origin, pointing left. */
function pen(len, { shadowed = true } = {}) {
  let s = shadowed ? `<rect x="10" y="-4" width="${len}" height="18" rx="9" fill="${NAVY}" opacity=".3" filter="url(#tight)" transform="translate(4 8)"/>` : "";
  s += `<path d="M0 0 L28 -6 L28 6 Z" fill="url(#metal)"/><path d="M4 0 L26 0" stroke="#475569" stroke-width=".8"/>`;
  s += `<rect x="27" y="-7.5" width="30" height="15" rx="2" fill="#0A1C2E"/>`;
  s += `<rect x="56" y="-9" width="${len - 56}" height="18" rx="9" fill="url(#penBody)"/>`;
  s += `<rect x="${r1(len * 0.52)}" y="-9.4" width="6" height="18.8" fill="url(#brass)"/>`;
  s += `<path d="M66 -5H${len - 14}" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>`;
  s += `<path d="M${r1(len * 0.6)} -10.5h${r1(len * 0.3)}a3.2 3.2 0 0 1 0 6.4h-${r1(len * 0.3)}Z" fill="url(#metal)"/>`;
  return s;
}

/** Quill: tip at the origin, nib end at x = 330 along the local x axis. */
function quill() {
  const vane = "M258 0C205 -15 110 -44 40 -38C16 -36 4 -24 0 -5C34 8 110 19 182 17C220 16 246 8 258 0Z";
  const clip = nid("q");
  let barbs = "";
  for (let x = 8; x < 256; x += 4.5) barbs += `M${r1(x)} -1L${r1(x - 40)} -50M${r1(x)} 1L${r1(x - 24)} 26`;
  let s = `<path d="${vane}" fill="${NAVY}" opacity=".22" filter="url(#tight)" transform="translate(5 10)"/>`;
  s += `<clipPath id="${clip}"><path d="${vane}"/></clipPath>`;
  s += `<path d="${vane}" fill="url(#feather)" stroke="#CBD5E1" stroke-width=".8"/>`;
  s += `<path d="${barbs}" clip-path="url(#${clip})" stroke="#94A3B8" stroke-width=".7" opacity=".7"/>`;
  s += `<path d="M84 -42l10 18 9-22ZM160 -30l8 18 10-16Z" fill="#DCE5EF"/>`;
  s += `<path d="M4 -4Q130 -3 258 0" fill="none" stroke="#B8C4D3" stroke-width="2" stroke-linecap="round"/>`;
  s += `<path d="M256 -2.6L334 -0.8L334 0.8L256 2.6Z" fill="#E7DCC5"/><path d="M318 -1L340 0L318 1Z" fill="#0A1C2E"/>`;
  return s;
}

function inkwell(cx, base) {
  let s = `<ellipse cx="${cx}" cy="${base + 4}" rx="96" ry="10" fill="${NAVY}" opacity=".28" filter="url(#tight)"/>`;
  s += `<path d="M${cx - 92} ${base}L${cx + 92} ${base}L${cx + 80} ${base - 14}L${cx - 80} ${base - 14}Z" fill="url(#wood)"/>`;
  s += `<path d="M${cx - 80} ${base - 13}H${cx + 80}" stroke="#FFFFFF" stroke-opacity=".25"/>`;
  s += `<path d="M${cx - 58} ${base - 14}C${cx - 64} ${base - 50} ${cx - 40} ${base - 66} ${cx - 20} ${base - 68}H${cx + 20}C${cx + 40} ${base - 66} ${cx + 64} ${base - 50} ${cx + 58} ${base - 14}Z" fill="url(#glass)"/>`;
  s += `<path d="M${cx - 44} ${base - 20}C${cx - 48} ${base - 44} ${cx - 34} ${base - 56} ${cx - 20} ${base - 59}" fill="none" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>`;
  s += `<rect x="${cx - 20}" y="${base - 80}" width="40" height="13" rx="2.5" fill="url(#brass)"/>`;
  s += `<ellipse cx="${cx}" cy="${base - 80}" rx="14" ry="3.2" fill="#0A1C2E"/>`;
  s += `<g transform="rotate(-34 ${cx - 20} ${base - 78})"><rect x="${cx - 58}" y="${base - 84}" width="38" height="8" rx="3" fill="url(#brass)"/><circle cx="${cx - 60}" cy="${base - 80}" r="5" fill="url(#brass)"/></g>`;
  return s;
}

/** Arched desk plaque with the badge lettering, after the client's reference. */
function plaque(cx, top, w, h, lines) {
  const shape = (i) => {
    const x0 = cx - w / 2 + i;
    const x1 = cx + w / 2 - i;
    const y0 = top + i;
    const y1 = top + h - i;
    const c = 18 - i * 0.3;
    return `M${x0} ${y0 + 34}Q${x0} ${y0 + 12} ${x0 + 24} ${y0 + 9}Q${cx} ${y0 - 10} ${x1 - 24} ${y0 + 9}Q${x1} ${y0 + 12} ${x1} ${y0 + 34}V${y1 - c}Q${x1} ${y1} ${x1 - c} ${y1}H${x0 + c}Q${x0} ${y1} ${x0} ${y1 - c}Z`;
  };
  let s = `<path d="${shape(0)}" fill="${NAVY}" opacity=".3" filter="url(#soft)" transform="translate(8 14)"/>`;
  s += `<path d="${shape(0)}" fill="url(#navyFrame)"/>`;
  s += `<path d="${shape(9)}" fill="url(#plaque)"/>`;
  s += `<path d="${shape(15)}" fill="none" stroke="#0F766E" stroke-width="1.4" stroke-opacity=".8"/>`;
  s += `<path d="${shape(0)}" fill="none" stroke="#FFFFFF" stroke-opacity=".18" stroke-width="1.2" transform="translate(-1 -1)"/>`;
  return s + lines;
}

/** Appointment card in the style of the MeeSeva checklist card. */
function appointmentCard() {
  let s = shadow(170, 190, 12, 0.26);
  s += `<rect width="170" height="190" rx="12" fill="#FFFFFF" stroke="#E2E8F0"/>`;
  s += `<path d="M0 12a12 12 0 0 1 12-12h146a12 12 0 0 1 12 12v26H0Z" fill="url(#teal)"/>`;
  s += `<path d="M16 19H96" stroke="#FFFFFF" stroke-opacity=".9" stroke-width="6" stroke-dasharray="30 5 45"/>`;
  for (const x of [38, 132]) s += `<rect x="${x - 3}" y="-8" width="6" height="18" rx="3" fill="url(#metal)"/>`;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const x = 16 + col * 29;
      const y = 52 + row * 30;
      const on = row === 2 && col === 3;
      s += `<rect x="${x}" y="${y}" width="22" height="22" rx="5" fill="${on ? "url(#teal)" : "#F1F5F9"}" stroke="${on ? "none" : "#E2E8F0"}"/>`;
      if (on) s += `<path d="m${x + 6} ${y + 11} 3.5 3.5 7-7" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  }
  s += `<path class="w" d="M16 176H130"/>`;
  return s;
}

/** Teal luggage-style tag with a string, as on the notice card. */
function tag(label1, label2) {
  let s = `<path d="M-46 -6C-30 -30 -12 -26 0 -14" fill="none" stroke="#B45309" stroke-opacity=".55" stroke-width="1.6"/>`;
  s += `<path d="M0 -22H128a8 8 0 0 1 8 8V22a8 8 0 0 1-8 8H0L-14 4Z" fill="${NAVY}" opacity=".22" filter="url(#tight)" transform="translate(3 5)"/>`;
  s += `<path d="M0 -22H128a8 8 0 0 1 8 8V22a8 8 0 0 1-8 8H0L-14 4Z" fill="url(#teal)"/>`;
  s += `<circle cx="0" cy="4" r="4" fill="#DCE5EF"/>`;
  s += text(70, 0, label1, 10.5, { fill: "#FFFFFF", spacing: 1.2, width: 104 });
  s += text(70, 19, label2, 17, { fill: "#FFFFFF", spacing: 0.6, width: 104 });
  return s;
}

function rubberStamp(cx, base) {
  let s = `<ellipse cx="${cx}" cy="${base + 3}" rx="64" ry="9" fill="${NAVY}" opacity=".3" filter="url(#tight)"/>`;
  s += `<rect x="${cx - 60}" y="${base - 8}" width="120" height="8" rx="2" fill="url(#rubber)"/>`;
  s += `<rect x="${cx - 64}" y="${base - 36}" width="128" height="30" rx="4" fill="url(#wood)"/>`;
  s += `<path d="M${cx - 58} ${base - 30}H${cx + 58}" stroke="#FFFFFF" stroke-opacity=".22" stroke-width="1.5"/>`;
  s += `<path d="M${cx - 16} ${base - 36}C${cx - 16} ${base - 62} ${cx - 30} ${base - 80} ${cx - 30} ${base - 104}C${cx - 30} ${base - 124} ${cx + 30} ${base - 124} ${cx + 30} ${base - 104}C${cx + 30} ${base - 80} ${cx + 16} ${base - 62} ${cx + 16} ${base - 36}Z" fill="url(#wood)"/>`;
  s += `<circle cx="${cx}" cy="${base - 136}" r="27" fill="url(#wood)"/>`;
  s += `<path d="M${cx - 15} ${base - 146}a17 17 0 0 1 17 -9" fill="none" stroke="#FFFFFF" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>`;
  s += `<path d="M${cx - 19} ${base - 104}C${cx - 19} ${base - 86} ${cx - 10} ${base - 70} ${cx - 9} ${base - 44}" fill="none" stroke="#FFFFFF" stroke-opacity=".3" stroke-width="2.5" stroke-linecap="round"/>`;
  return s;
}

function inkPad(x, y) {
  let s = shadow(120, 66, 8, 0.26);
  s += `<rect width="120" height="66" rx="8" fill="url(#metal)"/>`;
  s += `<rect x="8" y="8" width="104" height="50" rx="5" fill="#173A5E"/>`;
  s += `<rect x="8" y="8" width="104" height="50" rx="5" fill="#0F2942" opacity=".5" filter="url(#ink)"/>`;
  s += `<path d="M16 16H70" stroke="#FFFFFF" stroke-opacity=".18" stroke-width="3" stroke-linecap="round"/>`;
  return at(x, y, -6, s);
}

/** Navy ink impression (docs/11 D5) with approved wording. */
function inkStamp(cx, cy, r, label) {
  const arc = nid("arc");
  let s = `<g transform="rotate(-12 ${cx} ${cy})" opacity=".85" filter="url(#ink)">`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#173A5E" stroke-width="2.2"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r - 4.5}" fill="none" stroke="#173A5E" stroke-width=".9"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r * 0.42}" fill="none" stroke="#173A5E" stroke-width=".8" stroke-dasharray="1.4 2"/>`;
  s += `<path id="${arc}" d="M${cx - r + 11} ${cy}A${r - 11} ${r - 11} 0 1 1 ${cx + r - 11} ${cy}" fill="none"/>`;
  s += `<text font-size="${r1(r * 0.2)}" letter-spacing=".6" fill="#173A5E" ${FONT}><textPath href="#${arc}" startOffset="50%" text-anchor="middle">${label}</textPath></text>`;
  s += `<path d="M${cx - r * 0.2} ${cy + 1}l${r * 0.13} ${r * 0.13} ${r * 0.28} -${r * 0.28}" fill="none" stroke="#173A5E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `${s}</g>`;
}

// ---------------------------------------------------------------------------------------------
// Scenes
// ---------------------------------------------------------------------------------------------
const ART = {
  // Stamp paper visible: a fanned stack from the vendor, a manila envelope, the pen and a tag.
  "e-bond-paper": () =>
    frame(
      at(470, 58, 6, shadow(250, 300, 10) + `<rect width="250" height="300" rx="10" fill="url(#manila2)"/><path d="M0 12a12 12 0 0 1 12-12h226a12 12 0 0 1 12 12v40l-125 50L0 52Z" fill="url(#manila)"/><path d="M0 52l125 50 125-50" fill="none" stroke="#B45309" stroke-opacity=".25" stroke-width="2"/>`) +
        at(150, 70, -9, stampPaper(186, 262, { lines: true })) +
        at(214, 52, -2, stampPaper(186, 262)) +
        at(282, 66, 7, stampPaper(186, 262, { value: "500", words: "FIVE HUNDRED RUPEES" })) +
        at(560, 250, -8, tag("NON-JUDICIAL", "STAMP PAPER")) +
        at(150, 352, -11, pen(260)),
      { zoom: 1.12, cx: 435, cy: 210 },
    ),

  // The reference badge in full colour: plaque, quill and inkwell, plus the appointment card.
  "notarise-now": () =>
    frame(
      at(54, 120, -6, appointmentCard()) +
        plaque(
          400,
          62,
          236,
          264,
          `<path d="M322 130H350M450 130H478" stroke="#0F766E" stroke-width="2.4"/>` +
            text(400, 136, "IN-PERSON", 19, { fill: "#0F766E", spacing: 1.5, width: 92 }) +
            text(400, 214, "NOTARY", 76, { width: 176 }) +
            text(400, 246, "APPOINTMENT", 19, { spacing: 1.5, width: 140 }) +
            `<path d="M352 270H448" stroke="${NAVY}" stroke-opacity=".25" stroke-width="1.2"/>`,
        ) +
        at(796, -14, 118, quill()) +
        inkwell(640, 362),
      { zoom: 1.08, cx: 400, cy: 205 },
    ),

  // Three stamp papers standing side by side, each titled.
  "document-drafting": () =>
    frame(
      at(96, 78, -5, stampPaper(196, 286, { title: ["SALE DEED"], titleSize: 22 })) +
        at(506, 62, 5, stampPaper(196, 286, { title: ["RENTAL", "AGREEMENT"], titleSize: 18 })) +
        at(302, 50, 0, stampPaper(196, 286, { title: ["MEMORANDUM OF", "UNDERSTANDING"], titleSize: 15 }) + `<path d="M84 -8V22a6 6 0 0 0 12 0V-2a4.5 4.5 0 0 0-9 0V18" fill="none" stroke="url(#metal)" stroke-width="2.6" stroke-linecap="round"/>`) +
        at(560, 372, -14, pen(220)),
      { zoom: 1.07, cx: 410, cy: 205 },
    ),

  // Affidavit on stamp paper, stamped, with the rubber stamp, ink pad and pen.
  affidavit: () =>
    frame(
      at(318, 46, 7, stampPaper(214, 300, { title: [], lines: true, signature: false })) +
        at(250, 40, -4, stampPaper(214, 300, { title: ["AFFIDAVIT"], titleSize: 28 }) + inkStamp(150, 238, 34, "DRAFT PREPARED")) +
        inkPad(566, 300) +
        rubberStamp(724, 318) +
        at(70, 360, -10, pen(240)),
      { zoom: 1.05, cx: 420, cy: 205 },
    ),
};

const outDir = join(process.cwd(), "public", "media", "services");
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
for (const [key, build] of Object.entries(ART)) {
  await page.setContent(`<!doctype html><html><body style="margin:0">${build()}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ type: "png" });
  const webp = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    canvas.getContext("2d").drawImage(img, 0, 0);
    return canvas.toDataURL("image/webp", 0.86).split(",")[1];
  }, png.toString("base64"));
  writeFileSync(join(outDir, `${key}.webp`), Buffer.from(webp, "base64"));
  console.log(`${key}.webp ${(Buffer.byteLength(webp, "base64") / 1024).toFixed(1)} KB`);
}
await browser.close();
