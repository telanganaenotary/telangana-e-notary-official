import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BrandLogo } from '@/components/layout/brand-logo';
import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { PleadingMargin } from '@/components/layout/pleading-margin';
import { ScrollProgress } from '@/components/layout/scroll-progress';
import { GuillocheCorner, GuillocheDivider } from '@/components/ui/guilloche';
import { Reveal, staggerIndex } from '@/components/ui/reveal';
import { Seal } from '@/components/ui/seal';
import { SectionLabel } from '@/components/ui/section-label';
import { common } from '@/content/en/common';
import { BUSINESS_PHONE_2_E164, BUSINESS_PHONE_E164, SITE, SITE_ADDRESS_LINES } from '@/data/site';

const html = renderToStaticMarkup;
const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');
const unescape = (s: string) => s.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');

describe('motion primitives (docs/11 §5)', () => {
  it('Reveal adds a class only, so content is in the HTML without JS', () => {
    expect(html(<Reveal>Text</Reveal>)).toBe('<div class="reveal">Text</div>');
    expect(html(<Reveal as="ul" stagger className="grid"><li style={staggerIndex(2)}>a</li></Reveal>)).toBe(
      '<ul class="reveal-stagger grid"><li style="--i:2">a</li></ul>',
    );
  });

  it('SectionLabel prints a zero-padded number (no § sign) hidden from assistive technology', () => {
    const out = html(<SectionLabel index={1}>Services</SectionLabel>);
    expect(out).toContain('<span aria-hidden="true">01 · </span>Services');
    expect(out).not.toContain('§');
    expect(out).toContain('text-teal-700');
    expect(html(<SectionLabel index={12} tone="on-dark">X</SectionLabel>)).toContain('text-teal-300');
  });

  it('Seal is decorative by default and labelled on request', () => {
    expect(html(<Seal />)).toContain('aria-hidden="true"');
    const labelled = html(<Seal label="Telangana e-Notary" />);
    expect(labelled).toContain('role="img"');
    expect(labelled).toContain('aria-label="Telangana e-Notary"');
    expect(labelled).not.toContain('aria-hidden');
  });

  it('decorative devices are aria-hidden', () => {
    for (const node of [<GuillocheDivider key="d" />, <GuillocheCorner key="c" tone="on-dark" />, <ScrollProgress key="s" />]) {
      expect(html(node)).toContain('aria-hidden="true"');
    }
    expect(html(<PleadingMargin as="section">x</PleadingMargin>)).toBe('<section class="pleading-margin">x</section>');
  });

  it('new chrome and motion components are Server Components', () => {
    for (const file of [
      'src/components/ui/reveal.tsx',
      'src/components/ui/section-label.tsx',
      'src/components/ui/seal.tsx',
      'src/components/ui/guilloche.tsx',
      'src/components/layout/scroll-progress.tsx',
      'src/components/layout/pleading-margin.tsx',
      'src/components/layout/wordmark.tsx',
      'src/components/layout/brand-logo.tsx',
      'src/components/layout/seal-ring.tsx',
      'src/components/layout/signature-stroke.tsx',
      'src/components/layout/header.tsx',
      'src/components/layout/footer.tsx',
    ]) {
      expect(read(file), file).not.toMatch(/['"]use client['"]/);
    }
  });
});

describe('motion.css gating (docs/11 §4, §5, §9)', () => {
  const css = read('src/styles/motion.css').replace(/\/\*[\s\S]*?\*\//g, '');

  it('is imported by globals.css and carries the reduced-motion safety net', () => {
    expect(read('src/app/(site)/globals.css')).toContain('@import "../../styles/motion.css";');
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\*,\s*\*::before,\s*\*::after\s*\{[^}]*animation-duration: 0\.01ms !important/);
  });

  it('declares the motion tokens', () => {
    for (const token of ['--dur-instant: 100ms', '--dur-base: 280ms', '--dur-stage: 900ms', '--ease-out:', '--ease-spring:', '--dist-md: 20px']) {
      expect(css).toContain(token);
    }
  });

  it('keeps every animation and scroll timeline inside the no-preference block', () => {
    const motionStart = css.indexOf('@media (prefers-reduced-motion: no-preference)');
    expect(motionStart).toBeGreaterThan(0);
    const before = css.slice(0, motionStart);
    expect(before).not.toMatch(/animation(?:-timeline)?\s*:/);
    expect(css.slice(motionStart)).toContain('@supports (animation-timeline: view())');
  });

  it('never animates layout properties', () => {
    const keyframes = [...css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map((m) => m[1] ?? '');
    expect(keyframes.length).toBeGreaterThan(0);
    for (const body of keyframes) {
      const props = [...body.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]);
      for (const p of props) expect(['opacity', 'transform', 'stroke-dashoffset']).toContain(p);
    }
  });

  it('references pattern files by URL instead of inlining them', () => {
    expect(css).toContain('url("/brand/pattern/guilloche-divider.svg")');
    expect(css).not.toMatch(/data:image\/svg/);
  });

  it('never applies content-visibility to the sticky header', () => {
    const header = /\.site-header\s*\{[^}]*\}/.exec(css)?.[0] ?? '';
    expect(header).not.toContain('content-visibility');
  });
});

describe('pattern assets (docs/11 §11)', () => {
  it.each(['guilloche-divider.svg', 'guilloche-corner.svg', 'grain.svg'])('%s is a navy SVG of at most 8 KB', (name) => {
    const file = `public/brand/pattern/${name}`;
    expect(statSync(join(process.cwd(), file)).size).toBeLessThanOrEqual(8 * 1024);
    const svg = read(file);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('#0F2942');
    expect(svg).not.toMatch(/<text|<image|<script|feTurbulence/);
  });
});

describe('global chrome', () => {
  it('header: one labelled home link with the decorative supplied logo, no motion classes on load', () => {
    const out = html(<Header dict={common.header} />);
    expect(out.match(new RegExp(`aria-label="${common.header.homeLabel}"`, 'g'))).toHaveLength(1);
    expect(out).toContain('class="site-header sticky top-0');
    expect(out).not.toMatch(/\breveal\b|\bstamp\b/);
    expect(out).not.toMatch(/Government|Official|Department/);
  });

  it('header logo is the supplied artwork (outlines, no retyped text) within the docs/06 6 KB budget', () => {
    const logo = html(<BrandLogo className="h-11 w-auto" />);
    expect(logo).toMatch(/^<svg viewBox="4 4 630 192" aria-hidden="true" focusable="false"/);
    expect(logo).not.toContain('<text');
    expect(logo).toContain('fill-seal');
    expect(logo).toContain('fill-navy-900');
    expect(logo).toContain('fill-teal-700');
    expect(Buffer.byteLength(logo)).toBeLessThanOrEqual(6 * 1024);
    // The dark glass header (docs/11 A11) renders the same artwork with only the wordmark in white.
    const dark = html(<BrandLogo tone="dark" className="h-11 w-auto" />);
    expect(dark).toBe(logo.replace('<g class="fill-navy-900">', '<g class="fill-white">'));
    const header = html(<Header dict={common.header} />);
    expect(header).toContain(dark);
    expect(header).not.toContain('<text');
  });

  it('header is dark navy glass on every page: 64 px, 72 px from lg, light nav and a 44 px icon menu (docs/11 A11)', () => {
    const out = html(<Header dict={common.header} />);
    expect(out).toMatch(/^<header data-surface="dark" class="site-header sticky top-0 z-40 border-b border-white\/10 bg-navy-950\/88 backdrop-blur-md">/);
    expect(out).toContain('relative flex h-[63px] items-center justify-between gap-4 lg:h-[71px]');
    for (const l of common.header.nav) {
      expect(out).toMatch(new RegExp(`<a class="[^"]*text-navy-100 [^"]*hover:bg-white/10 hover:text-white focus-visible:outline-teal-300" href="${l.href}">${l.label}</a>`));
    }
    // Contact sits right after Legality. The same list feeds the desktop nav and the mobile drawer (two links).
    const hrefs = common.header.nav.map((l) => l.href);
    expect(hrefs.indexOf('/contact')).toBe(hrefs.indexOf('/legality') + 1);
    expect(out.match(/href="\/contact"/g)).toHaveLength(2);
    expect(out).toMatch(/<a class="[^"]*rounded-xl border border-teal-300\/30 bg-teal-700 [^"]*shadow-\[0_0_22px_rgb\(13_148_136\/0\.35\)\] [^"]*max-lg:hidden" href="\/services">Start a request<\/a>/);
    expect(out).toMatch(new RegExp(`<button type="button" aria-expanded="(?:true|false)" aria-controls="[^"]+" aria-label="${common.header.menuLabel}" class="[^"]*size-11 [^"]*text-white`));
    // No top non-affiliation strip on any page (product guardrail 1).
    expect(out).not.toMatch(/role="note"/);
  });

  it('footer keeps every legal string, link and the email, with no legal name or street address', () => {
    const out = unescape(
      html(
        <Footer
          dict={common.footer}
          serviceLabels={common.serviceLabels}
          email={SITE.email.support}
          phones={[BUSINESS_PHONE_E164, BUSINESS_PHONE_2_E164]}
          sealRingText={common.footer.sealRingText}
          social={SITE.social}
        />,
      ),
    );
    const f = common.footer;
    const strings = [
      f.servicesHeading,
      f.documents.heading,
      f.legal.heading,
      f.contactHeading,
      f.hoursLabel,
      f.hoursValue,
      f.emailLabel,
      f.grievance.label,
      f.disclaimerHeading,
      f.disclaimerLink.label,
      f.copyright,
      ...f.disclaimer,
      ...Object.values(common.serviceLabels),
      ...f.documents.links.map((l) => l.label),
      ...f.legal.links.map((l) => l.label),
    ];
    // The time range of the support hours sits in its own mono span, so that line is checked as plain text.
    const plain = out.replace(/<[^>]*>/g, '');
    for (const s of strings) expect(s === f.hoursValue ? plain : out).toContain(s);
    expect(out).toContain(`href="mailto:${SITE.email.support}"`);
    // The business number sits in the contact card as the only tel: link (owner decision, 2026-12).
    expect(out).toContain(f.phoneLabel);
    expect(out.match(/href="tel:/g)).toHaveLength(2);
    expect(out).toContain(`href="tel:${BUSINESS_PHONE_E164}"`);
    expect(out).toContain('+91 83400 06050');
    expect(out).toContain('+91 83400 06080');
    // "Contact us" links to /contact from inside the concierge card, next to the Grievance officer link.
    const card = out.slice(out.indexOf(f.contactHeading));
    expect(card).toMatch(/<a class="[^"]*" href="\/contact">Contact us<\/a>/);
    expect(card.indexOf('href="/contact"')).toBeLessThan(card.indexOf(`href="${f.grievance.href}">${f.grievance.label}`));
    expect(out.match(/href="\/contact"/g)).toHaveLength(1);
    expect(out).toContain('data-surface="dark"');
    // Social profiles: Facebook and Instagram only, opening in a new tab, with accessible names.
    expect(out).toContain(f.socialHeading);
    for (const s of SITE.social) {
      expect(out).toContain(`href="${s.url}"`);
      expect(out).toContain(`aria-label="${f.socialLabels[s.network]}"`);
    }
    expect(out.match(/target="_blank" rel="noopener noreferrer" aria-label=/g)).toHaveLength(SITE.social.length);
    // Business positioning amendment (docs/11): the chrome never names the legal entity or the street.
    expect(out).not.toContain(SITE.legalName);
    expect(out).not.toContain(SITE.address.streetAddress);
    expect(out).not.toContain(SITE_ADDRESS_LINES[0]);
    expect(out).not.toMatch(/eNotary|eNOTARY/);
    expect(out).toContain('e-NOTARY');
  });

  it('seal ring uses only the brand wordmark and the service area', () => {
    expect(common.footer.sealRingText).toBe('TELANGANA e-NOTARY \u00b7 DOCUMENT SUPPORT ACROSS TELANGANA \u00b7 ');
    expect(common.footer.sealRingText).not.toContain(SITE.legalName.toUpperCase());
  });
});
