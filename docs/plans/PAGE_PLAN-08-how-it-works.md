# PAGE_PLAN · Home §3 "How it works": The file moves

Status: implemented, owner sign-off pending (docs/11 Amendment A8). Evidence: `docs/plans/screens/08-how-it-works/` (run `capture.mjs` there; `PW_CHANNEL=msedge` if the bundled Chromium is not installed).

## Goal
Replace the generic navy card with five identical glass tiles, icon squares, glow blobs and a dotted rail (all on the A3.2 "AI look" list) with one physical, legal-office scene that tells the request story while the reader scrolls.

## Composition
- **Full-bleed navy-900 band** with the footer's 4 % paper grain. No rounded card, no glow. Crimson appears only as the 2 × 40 px SealRule above the eyebrow (A2.2).
- **Header row:** eyebrow + H2 (7 cols), intro (5 cols).
- **Order sheet (left, 5 cols):** the five steps as an `<ol>`. Each step names who acts, alternating **You / Our team** (taken from the step text, no new facts). Each row is punched on the margin, and a **treasury-tag cord** (twisted teal string, metal tips at both ends) runs through the holes. No numerals or step badges (A2.5).
- **Desk (right, 7 cols, aria-hidden):** one paper per step, overlapping like a real desk:
  1. Enquiry slip: service, handwritten fields, consent tick, Send, then the reference chip (the format `TEN-YYMMDD-XXXXX`, §10.4).
  2. Telephone-message slip torn from a pad: "Will call back" ticked and circled in pen.
  3. Fee memo with a torn edge: stamp duty "face value", service charge "shown separately", "Razorpay link sent". No amounts.
  4. Affidavit tied with a treasury tag (the desk shows through the punched holes): lines written, signed, navy `CHECKED` stamp (D5, §10.3 list).
  5. Dispatch envelope (teal/navy airmail border, "Speed Post · Courier", HARD COPY label) with a "Soft copy · email or WhatsApp" tag.
- **Colophon:** the three highlights and a `Start a request` CTA.

## Layout per breakpoint
| Width | Layout |
|---|---|
| 320–1023 | Heading, intro, desk (full width, max 36 rem, square), then the order sheet, then the colophon (stacked) |
| ≥ 1024, window ≥ 720 px tall | Steps and desk pinned under the header for 220 svh of scroll (`.journey` 320 svh, `.journey-pin` sticky) |
| ≥ 1024, shorter window | Side by side, not pinned |

## Motion (CSS only, scroll-linked, no JS, nothing time-based)
- Pinned: named view timeline `--journey` on `.journey`. Step *i* owns 21 % of the contain range, starting at −14 % so the first paper lands while the heading is still visible. In each step the paper lands (opacity, translate, rotate; opaque by 30 % of its travel), then its details write (`stroke-dashoffset`), press in (`scale`, `opacity`) or appear (`opacity`); the stamp uses the §5.4 keyframe. The matching step goes from 0.7 to full opacity (AA holds at 0.7: body text ≥ 5.6:1), its eyelet fills, and the cord grows to the next hole.
- Not pinned: the desk assembles on its own view timeline (done by `cover 51 %`); each step reveals on its own view; eyelet and cord follow the step's view.
- Reduced motion, print and browsers without `animation-timeline`: the finished desk and fully threaded cord, nothing pinned.
- Compositor properties only (tested). At most 3 parts move at once (each window ≤ 0.16 of a step, staggered).

## Files
- `src/components/home/process-flow.tsx` (section), `src/components/home/journey-desk.tsx` (scene, Server Component)
- `src/styles/home.css` (journey components, keyframes `j-arrive`, `j-pop`, `j-step`, both motion modes, print reset). Old rail, glow and `home-cv-process` rules removed: the section no longer uses `content-visibility`, because the pinned height is in `svh`.
- `src/content/en/home.ts`, `src/lib/i18n/types.ts`: `by`, `cta`, `scene`; step icons dropped; the intro now names the Notaries Act, 1952 (docs/05).

## JS islands
None added. Route JS unchanged; CSS 18.0 KB gzip on `/` (cap 25 KB).

## Needs owner input
- Stamp text `CHECKED` (§10.3 list).
- Words on the papers: "Rental agreement" as the sample service, "Telephone message", "Fee memo", "Speed Post · Courier".

## Verification
typecheck, lint, check:forbidden, unit tests (1168), build and check:budgets pass. Screenshots: static at 320 / 390 / 768 / 1024 / 1280 (no horizontal scroll), pinned storyboard at 1280 × 900 and 1024 × 768, phone assembly at 390.
