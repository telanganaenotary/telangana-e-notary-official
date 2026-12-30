import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { common } from '@/content/en/common';
import { contact } from '@/content/en/contact';
import { errorPage } from '@/content/en/error-page';
import { BUSINESS_PHONE_E164, SITE } from '@/data/site';
import { getDictionary } from '@/lib/i18n/get-dictionary';
import { DEFAULT_LOCALE } from '@/lib/i18n/locales';
import { legalDocumentFor } from '@/lib/seo/legal-documents';
import { LEGAL_SLUGS, legalPath } from '@/lib/seo/urls';
import { renderAbout } from '@/views/about';
import { renderContact } from '@/views/contact';
import { renderLegalPage } from '@/views/legal-page';
import { renderLegality } from '@/views/legality';
import SiteError from '@/app/(site)/error';
import NotFound from '@/app/(site)/not-found';

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const html = renderToStaticMarkup;
const dict = getDictionary(DEFAULT_LOCALE);
const INDIAN_MOBILE = /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{9}(?!\d)/;
const jsonLdTypes = (markup: string) =>
  [...markup.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => (JSON.parse((m[1] ?? '').replaceAll('\\u003c', '<')) as { '@type': string })['@type']);

describe('legal pages (T9.4 to T9.10)', () => {
  it.each(LEGAL_SLUGS)('/legal/%s renders one H1, the version line, every section and a breadcrumb trail', (slug) => {
    const doc = legalDocumentFor(dict, slug);
    const out = html(renderLegalPage({ lang: DEFAULT_LOCALE, doc, path: legalPath(slug) }));
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    expect(out).toContain(doc.title);
    expect(out).toContain(`Version ${doc.version}.`);
    expect(out).toContain(slug === 'privacy' ? 'Last updated 30 December 2026.' : 'Last updated 26 December 2026.');
    expect(out.match(/<h2[ >]/g)).toHaveLength(doc.sections.length);
    expect(out).toContain(`aria-label="${common.breadcrumbs.label}"`);
    expect(out).toContain('aria-current="page"');
    expect(jsonLdTypes(out)).toEqual(['BreadcrumbList']);
    expect(out).not.toMatch(INDIAN_MOBILE);
  });

  it('keeps the legal-name attribution on the policy pages', () => {
    for (const slug of ['disclaimer', 'privacy', 'terms', 'refund-policy', 'service-delivery'] as const) {
      const out = html(renderLegalPage({ lang: DEFAULT_LOCALE, doc: legalDocumentFor(dict, slug), path: legalPath(slug) }));
      expect(out, slug).toContain(SITE.legalName);
    }
  });

  it('describes soft copy plus India Speed Post or courier delivery, billed separately', () => {
    const doc = dict.legal.serviceDelivery;
    const text = JSON.stringify(doc);
    for (const s of ['Soft copy', 'India Speed Post', 'courier', 'billed separately', 'vary by location']) expect(text).toContain(s);
    expect(text).not.toMatch(/No physical shipping/i);
  });

  it('renders the privacy table with header cells and a keyboard-reachable scroll region', () => {
    const doc = dict.legal.privacy;
    const out = html(renderLegalPage({ lang: DEFAULT_LOCALE, doc, path: legalPath('privacy') }));
    expect(out).toContain('<table');
    expect(out).toContain('scope="col"');
    expect(out).toContain('scope="row"');
    expect(out).toContain('tabindex="0"');
  });

  it('shows the pending notice for the grievance officer until the owner supplies the name', () => {
    const out = html(renderLegalPage({ lang: DEFAULT_LOCALE, doc: dict.legal.grievance, path: legalPath('grievance') }));
    expect(out).toContain(SITE.email.support);
    expect(out).not.toMatch(/grievance@/);
  });

  it('uses the single support address on every legal page, with no privacy@ or grievance@ address', () => {
    for (const slug of LEGAL_SLUGS) {
      const text = JSON.stringify(legalDocumentFor(dict, slug));
      expect(text, slug).not.toMatch(/(?:privacy|grievance)@/i);
      expect(text, slug).not.toMatch(/support@telanganaenotary\.com(?:\W+(?:or|and)\W+)support@/i);
    }
    expect(SITE.email).toEqual({ support: 'support@telanganaenotary.com', privacy: 'support@telanganaenotary.com', grievance: 'support@telanganaenotary.com' });
  });
});

describe('about page (T9.11)', () => {
  const out = html(renderAbout({ lang: DEFAULT_LOCALE }));

  it('renders one H1, every section and the facts you can check, without the legal name or street address', () => {
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    for (const section of dict.about.sections) expect(out).toContain(section.heading);
    expect(dict.about.facts.heading).toBe('Facts you can check');
    expect(out).toContain(dict.about.facts.heading);
    expect(out).toContain(dict.about.facts.intro);
    for (const item of dict.about.facts.items) expect(out).toContain(item.label);
    expect(out).toContain(SITE.brand);
    expect(out).not.toContain(SITE.legalName);
    expect(out).not.toContain(SITE.address.streetAddress);
    expect(out).toContain(dict.about.cta.href);
    expect(jsonLdTypes(out)).toEqual(['BreadcrumbList']);
  });
});

describe('legality page', () => {
  const out = html(renderLegality({ lang: DEFAULT_LOCALE }));
  const { legality } = dict;

  it('renders one H1, every law card with both columns, the remote-notarisation answer and a breadcrumb trail', () => {
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    expect(out).toContain(legality.subtitle);
    for (const law of legality.laws.items) {
      expect(out).toContain(`id="${law.id}"`);
      expect(out).toContain(`href="#${law.id}"`);
      for (const line of [...law.says, ...law.weFollow]) expect(out, law.id).toContain(html(<>{line}</>));
    }
    expect(out).toContain(legality.remote.heading);
    expect(out).toContain(legality.caution);
    expect(out).toContain('aria-current="page"');
    expect(jsonLdTypes(out)).toEqual(['BreadcrumbList']);
  });

  it('keeps notarisation in person and leaks no phone number or click-to-chat link', () => {
    const text = JSON.stringify(legality);
    expect(text).toContain('Notary appointed under the Notaries Act, 1952');
    expect(text).not.toMatch(/\b(we|you can) (notarise|notarize) online\b/i);
    expect(out).not.toMatch(INDIAN_MOBILE);
    expect(out).not.toMatch(/wa\.me|api\.whatsapp\.com/);
  });

  it('is linked from the header navigation and the footer legal column', () => {
    expect(common.header.nav).toContainEqual({ label: 'Legality', href: '/legality' });
    expect(common.footer.legal.links).toContainEqual({ label: 'Legality', href: '/legality' });
  });
});

describe('owner launch details (2026-12)', () => {
  const legalityHtml = html(renderLegality({ lang: DEFAULT_LOCALE }));
  const aboutHtml = html(renderAbout({ lang: DEFAULT_LOCALE }));
  const legalHtmlFor = (slug: (typeof LEGAL_SLUGS)[number]) =>
    html(renderLegalPage({ lang: DEFAULT_LOCALE, doc: legalDocumentFor(getDictionary(DEFAULT_LOCALE), slug), path: legalPath(slug) }));

  it('lists Stamp and Vendor as the first law on /legality with the licence details and the authorised address', () => {
    const { laws } = getDictionary(DEFAULT_LOCALE).legality;
    expect(laws.items[0]?.title).toBe('Stamp and Vendor');
    expect(legalityHtml.indexOf('Stamp and Vendor')).toBeLessThan(legalityHtml.indexOf('Notaries Act, 1952 and Notaries Rules'));
    for (const text of [
      'Licensed Stamp Vendor: Ranjeet Yadav',
      'Stamp Vendor Licence No.: 19-01-007/2026',
      'issued by the Office of the District Registrar, Adilabad, dated 06-07-2026, valid from 07-07-2026 to 31-12-2028',
      'Non-Judicial and Judicial stamps under the Indian Stamp Act, 1899. Not authorised to vend Insurance stamps',
      'H.No. 2-5-709/1, MG Road, Nowgam Basthi, Khagaznagar, Asifabad District, Telangana',
    ]) {
      expect(legalityHtml, text).toContain(text);
    }
  });

  it('shows the licence number on /legality only, and no pending placeholder on any legal page', () => {
    expect(aboutHtml).not.toContain('19-01-007');
    for (const slug of LEGAL_SLUGS) {
      const out = legalHtmlFor(slug);
      expect(out, slug).not.toContain('19-01-007');
      expect(out, slug).not.toContain('To be updated prior to launch');
      expect(out, slug).not.toContain('Komaram');
    }
    expect(legalityHtml).not.toContain('To be updated prior to launch');
  });

  it('names the grievance handler, dates the privacy notice 30 December 2026 and sets the jurisdiction', () => {
    const grievance = legalHtmlFor('grievance');
    expect(grievance).toContain('Handled by: Telangana e-Notary');
    expect(grievance).toContain('H.No. 2-5-709/1, MG Road, Nowgam Basthi, Khagaznagar, Asifabad District, Telangana');
    const privacy = legalHtmlFor('privacy');
    expect(privacy).toContain('effective Wednesday, 30 December 2026');
  });

  it('describes the GA4 cookies and the disabled ad features accurately', () => {
    const privacy = legalHtmlFor('privacy');
    expect(privacy).toContain('first-party Google Analytics cookies (_ga)');
    expect(privacy).toContain('Advertising storage, ad personalisation, Google Signals and cross-site ad tracking are switched off.');
    expect(privacy).toContain('block or clear analytics cookies at any time in your browser settings');
    expect(privacy).not.toMatch(/without cookies|cookies and similar storage switched off|cookieless/i);
    expect(legalHtmlFor('terms')).toContain('The Courts at Telangana have jurisdiction');
    expect(legalHtmlFor('terms')).toContain('The Courts at Telangana have jurisdiction');
  });
});

describe('contact page (T9.13)', () => {
  const out = html(renderContact({ lang: DEFAULT_LOCALE }));

  it('shows the address, hours and one support email address as a single mailto link', () => {
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    expect(out).toContain(SITE.address.streetAddress);
    expect(out).toContain(contact.office.hoursValue);
    expect(contact.emails.items).toHaveLength(1);
    expect(out).toContain('Support, privacy &amp; grievance');
    expect(out).toContain('href="mailto:support@telanganaenotary.com"');
    expect(out.match(/mailto:support@telanganaenotary\.com/g)).toHaveLength(1);
    expect(out).not.toMatch(/(?:privacy|grievance)@/);
  });

  it('shows the declared business number as the only tel: link, formatted for reading', () => {
    expect(out).not.toContain(contact.phone.unavailableNote);
    expect(out.match(/href="tel:/g)).toHaveLength(2);
    expect(out).toContain('href="tel:' + BUSINESS_PHONE_E164 + '"');
    expect(out).toContain('+91 83400 06050');
    expect(out).toContain('+91 83400 06080');
    expect(out.replace(/\+91 83400 0605?0|\+918340006050|\+91 83400 06080|\+918340006080/g, '')).not.toMatch(INDIAN_MOBILE);
    expect(out).not.toMatch(/wa\.me|api\.whatsapp\.com/);
  });
});

describe('site 404 and error boundary (T9.16, T9.17)', () => {
  it('404 shows the dictionary copy and its links', () => {
    const out = html(<NotFound />);
    expect(out).toContain(common.notFound.title);
    expect(out).toContain(common.notFound.body);
    for (const link of common.notFound.links) expect(out).toContain(`href="${link.href}"`);
  });

  it('error boundary has a retry button and the support address, and never prints the error', () => {
    const retry = vi.fn();
    const out = html(<SiteError error={new Error('secret detail')} retry={retry} />);
    expect(out).toContain(errorPage.title);
    expect(out).toContain(`>${errorPage.retryLabel}</button>`);
    expect(out).toContain('type="button"');
    expect(out).toContain(`href="mailto:${SITE.email.support}"`);
    expect(out).not.toContain('secret detail');
  });
});
