import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FormProvider, useForm } from 'react-hook-form';
import { describe, expect, it } from 'vitest';
import { CatalogueSearch } from '@/components/catalogue/catalogue-search';
import { CategoryList } from '@/components/catalogue/category-list';
import { ItemRow, requestHref } from '@/components/catalogue/item-row';
import { ConsentBlock } from '@/components/forms/consent-block';
import { ContactFields, CONTACT_DEFAULTS } from '@/components/forms/contact-fields';
import { EnquiryForm } from '@/components/forms/enquiry-form';
import { EnquiryFormContext } from '@/components/forms/enquiry-form-context';
import { ErrorSummary } from '@/components/forms/error-summary';
import { FallbackSummaryDialog } from '@/components/forms/fallback-summary-dialog';
import { HoneypotField } from '@/components/forms/honeypot-field';
import { countryOptions, formatPhoneInput, phoneErrorText } from '@/components/forms/phone-field';
import { SubmitStatus } from '@/components/forms/submit-status';
import { TurnstileField } from '@/components/forms/turnstile-field';
import { ChecklistInteractive } from '@/components/meeseva/checklist-interactive';
import { DepartmentGrid } from '@/components/meeseva/department-grid';
import { documents } from '@/content/en/documents';
import { errors } from '@/content/en/errors';
import { forms } from '@/content/en/forms';
import { PRIVACY_POLICY_VERSION } from '@/content/en/legal/versions';
import { meeseva } from '@/content/en/meeseva';
import { ALL_CATALOGUE_ITEMS } from '@/data/catalogue';
import { MEESEVA_DEPARTMENTS } from '@/data/meeseva/departments';
import { consentNoticeText } from '@/lib/domain/enquiry/notice';

const html = renderToStaticMarkup;

function FormHarness({ children, values }: { children: ReactNode; values?: Record<string, unknown> }) {
  const methods = useForm({ defaultValues: { contact: CONTACT_DEFAULTS, consent: {}, details: {}, ...values } });
  return (
    <EnquiryFormContext.Provider value={{ service: 'affidavit', forms, errors, submitting: false }}>
      <FormProvider {...methods}>{children}</FormProvider>
    </EnquiryFormContext.Provider>
  );
}

describe('catalogue components', () => {
  const item = ALL_CATALOGUE_ITEMS.find((i) => i.caveat) ?? ALL_CATALOGUE_ITEMS[0]!;

  it('ItemRow anchors on the item id, shows the caveat and links to the request form', () => {
    const out = html(<ul><ItemRow item={item} dict={documents.category} /></ul>);
    expect(out).toContain(`id="${item.id}"`);
    expect(out).toContain(documents.category.requestCta);
    expect(out).toContain(`href="/services/${item.serviceKey}?item=${encodeURIComponent(item.id)}#request"`);
    if (item.caveat) expect(out).toContain(item.caveat);
  });

  it('requestHref encodes the id', () => {
    expect(requestHref({ id: 'a b&c', serviceKey: 'affidavit' })).toBe('/services/affidavit?item=a%20b%26c#request');
  });

  it('CategoryList links every category of the kind with its title count', () => {
    const out = html(<CategoryList kind="affidavit" dict={documents.category} />);
    expect(out.match(/<li /g)).toHaveLength(14);
    expect(out).toContain('href="/documents/affidavits/');
    const total = [...out.matchAll(/(\d+) titles/g)].reduce((sum, m) => sum + Number(m[1]), 0);
    expect(total).toBe(ALL_CATALOGUE_ITEMS.filter((i) => i.kind === 'affidavit').length);
  });

  it('CatalogueSearch renders a labelled search input and a polite status region, and no catalogue data', () => {
    const out = html(<CatalogueSearch hub={documents.hub} category={documents.category} />);
    expect(out).toContain('type="search"');
    expect(out).toContain(`>${documents.hub.searchLabel}`);
    expect(out).toContain('aria-live="polite"');
    expect(out).toContain('role="search"');
    expect(out).not.toContain('<li');
  });

  it('CatalogueSearch loads each kind with a dynamic import and never sends the search term', () => {
    const source = readFileSync(join(process.cwd(), 'src/components/catalogue/catalogue-search.tsx'), 'utf8');
    for (const file of ['affidavits', 'deeds', 'agreements', 'nri']) expect(source).toContain(`import("@/data/catalogue/${file}")`);
    expect(source).not.toMatch(/^import .* from "@\/data\/catalogue(?:\/(?:affidavits|deeds|agreements|nri))?";/m);
    expect(source).toMatch(/track\("catalogue_search", \{ kind: searched \}\)/);
  });
});

describe('MeeSeva components', () => {
  it('DepartmentGrid links all 9 departments', () => {
    const out = html(<DepartmentGrid dict={meeseva.index} />);
    expect(MEESEVA_DEPARTMENTS).toHaveLength(9);
    for (const d of MEESEVA_DEPARTMENTS) expect(out).toContain(`href="/meeseva-checklist/${d.slug}"`);
    expect(out.match(/<li /g)).toHaveLength(9);
  });

  const service = MEESEVA_DEPARTMENTS.flatMap((d) => d.services).find((s) => s.checklist.some((c) => c.identityDocument))!;

  it('ChecklistInteractive shows a radio group per item, progress, and the identity note on identity items only', () => {
    const [first] = service.checklist;
    const out = html(
      <ChecklistInteractive items={service.checklist} values={{ [first!.id]: 'have' }} onChange={() => undefined} dict={meeseva.checklist} idPrefix="chk" />,
    );
    expect(out.match(/<fieldset/g)).toHaveLength(service.checklist.length);
    expect(out).toContain(`1 of ${service.checklist.length} documents answered`);
    expect(out).toContain('aria-live="polite"');
    const identityCount = service.checklist.filter((c) => c.identityDocument).length;
    expect(out.split(meeseva.checklist.identityReminder).length - 1).toBe(identityCount);
    expect(out).toContain('checked=""');
    expect(out.match(/checked=""/g)).toHaveLength(1);
  });
});

describe('form building blocks', () => {
  it('HoneypotField is an off-screen, untabbable "website" input', () => {
    const out = html(<HoneypotField label={forms.honeypot.label} />);
    expect(out).toContain('name="website"');
    expect(out).toContain('tabindex="-1"');
    expect(out).toContain('autoComplete="off"');
    expect(out).toContain('aria-hidden="true"');
    expect(out).toContain('Leave this empty');
    expect(out).not.toContain('display:none');
  });

  it('country options start with the priority list, then the rest by name', () => {
    const codes = countryOptions(null).map((o) => o.code);
    expect(codes.slice(0, 11)).toEqual(['IN', 'AE', 'US', 'GB', 'SA', 'QA', 'KW', 'OM', 'AU', 'CA', 'SG']);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.length).toBeGreaterThan(200);
    expect(countryOptions(null)[0]?.label).toBe('IN (+91)');
  });

  it('formatPhoneInput groups digits and follows a pasted +code', () => {
    expect(formatPhoneInput('9876543210', 'IN').national).toBe('98765 43210');
    expect(formatPhoneInput('+971501234567', 'IN').country).toBe('AE');
    expect(formatPhoneInput('', 'IN')).toEqual({ country: 'IN', national: '' });
  });

  it('phone errors name the format for the chosen country', () => {
    expect(phoneErrorText('errors.phone.invalid', 'IN', null, forms.phone, errors)).toBe(forms.phone.errorIndia);
    expect(phoneErrorText('errors.phone.invalid', 'AE', null, forms.phone, errors)).toContain('+971');
    expect(phoneErrorText('errors.email.invalid', 'IN', null, forms.phone, errors)).toBe(errors['errors.email.invalid']);
  });

  it('ContactFields hides the abroad fields until "I live outside India" is chosen', () => {
    const india = html(<FormHarness><ContactFields /></FormHarness>);
    expect(india).toContain('autoComplete="tel-national"');
    expect(india).toContain('inputMode="tel"');
    expect(india).toContain('id="contact-residency-district"');
    expect(india).not.toContain('contact-residency-timeZone');
    expect(india).not.toContain('contact-residency-callbackWindowIst');
    expect(india).toContain(forms.contact.residencyKind.abroad);

    const abroad = html(
      <FormHarness values={{ contact: { ...CONTACT_DEFAULTS, residency: { kind: 'abroad' } } }}>
        <ContactFields />
      </FormHarness>,
    );
    expect(abroad).toContain('id="contact-residency-country"');
    expect(abroad).toContain('id="contact-residency-timeZone"');
    expect(abroad).toContain('id="contact-residency-callbackWindowIst"');
    expect(abroad).not.toContain('id="contact-residency-district"');
    expect(abroad).toContain(forms.contact.callbackWindow['19-22']);
  });

  it('ConsentBlock renders the exact notice and labels, the policy version, and an unticked optional box', () => {
    const out = html(<FormHarness><ConsentBlock /></FormHarness>);
    const text = out.replace(/<span class="sr-only">[^<]*<\/span>/g, '').replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
    const notice = consentNoticeText(forms.consent).split('\n');
    expect(text).toContain(notice[0]!);
    expect(text).toContain(forms.consent.privacyLabel);
    expect(text).toContain(forms.consent.whatsappLabel);
    expect(out).toContain(forms.common.whyWeAsk);
    expect(out).toContain('<details');
    expect(out).toContain(`value="${PRIVACY_POLICY_VERSION}"`);
    expect(out).toContain('type="hidden"');
    expect(out).toContain('href="/legal/privacy"');
    expect(out).not.toMatch(/id="consent-whatsappUpdates"[^>]*checked/);
    expect(out).toMatch(/id="consent-privacyNotice"[^>]*required/);
    expect(out).not.toMatch(/id="consent-privacyNotice"[^>]*checked/);
  });

  it('ErrorSummary lists each message with a link to its field, and renders nothing when empty', () => {
    const out = html(
      <ErrorSummary heading="Fix these" items={[{ id: 'contact-phone-national', label: 'Mobile number', message: 'Bad number' }]} />,
    );
    expect(out).toContain('role="alert"');
    expect(out).toContain('tabindex="-1"');
    expect(out).toContain('href="#contact-phone-national"');
    expect(out).toContain('Mobile number: Bad number');
    expect(html(<ErrorSummary heading="x" items={[]} />)).toBe('');
  });

  it('SubmitStatus keeps a polite live region and shows the reference, copy button and 3 bullets', () => {
    const idle = html(<SubmitStatus state={{ kind: 'idle' }} dict={forms} />);
    expect(idle).toContain('aria-live="polite"');
    const ok = html(<SubmitStatus state={{ kind: 'success', ref: 'TEN-261218-634TW', duplicate: false }} dict={forms} onNewRequest={() => undefined} />);
    expect(ok).toContain('TEN-261218-634TW');
    expect(ok).toContain(forms.success.copyRef);
    expect(ok).toContain(forms.success.whatNextHeading);
    expect(ok.match(/<li>/g)).toHaveLength(3);
    expect(ok).toContain(forms.success.officeHours);
    const failed = html(<SubmitStatus state={{ kind: 'failure', message: 'Down' }} dict={forms} />);
    expect(failed).toContain('role="alert"');
    expect(failed).toContain('Down');
  });

  it('FallbackSummaryDialog is a closed native dialog with a read-only summary and a mailto link', () => {
    const out = html(
      <FallbackSummaryDialog open={false} summary={'Name: Asha\nService: Affidavit'} reference="TEN-261218-634TW" service="affidavit" supportEmail="support@telanganaenotary.com" dict={forms.fallbackDialog} onClose={() => undefined} />,
    );
    expect(out).toContain('<dialog');
    expect(out).not.toMatch(/<dialog[^>]*\sopen/);
    expect(out).toContain('readOnly=""');
    expect(out).toContain('href="mailto:support@telanganaenotary.com?subject=My%20request%20TEN-261218-634TW&amp;body=Name%3A%20Asha');
    expect(out).toContain(forms.fallbackDialog.copy);
    expect(out).toContain(forms.fallbackDialog.close);
    expect(out).toContain('TEN-261218-634TW');
  });

  it('TurnstileField renders only a placeholder on the server (the widget mounts near the viewport)', () => {
    const out = html(<TurnstileField service="affidavit" dict={forms.turnstile} onToken={() => undefined} />);
    expect(out).toContain('id="meta-turnstileToken"');
    expect(out).not.toContain('iframe');
    expect(out).not.toContain('cf-turnstile');
  });

  it('EnquiryForm server-renders the shell without validation attributes or a mounted widget', () => {
    const out = html(
      <EnquiryForm service="affidavit" forms={forms} errors={errors}>
        <p>details go here</p>
      </EnquiryForm>,
    );
    expect(out).toContain('<form');
    expect(out).toContain('noValidate=""');
    expect(out).toContain('id="request"');
    expect(out).toContain('details go here');
    expect(out).toContain('name="website"');
    expect(out).toContain(forms.common.submit);
    expect(out).toContain(forms.common.sensitiveDataWarning);
    expect(out).not.toContain('iframe');
    expect(out).not.toContain('type="file"');
    expect(out).not.toMatch(/\bchecked=""[^>]*consent-privacyNotice/);
  });
});

describe('Batch 2 client safety', () => {
  const dirs = ['src/components/catalogue', 'src/components/meeseva', 'src/components/forms', 'src/lib/forms', 'src/lib/catalogue'];
  const files = dirs.flatMap((dir) =>
    readdirSync(join(process.cwd(), dir))
      .filter((name) => /\.tsx?$/.test(name))
      .map((name) => join(dir, name)),
  );

  it('covers the expected files', () => {
    expect(files.length).toBeGreaterThanOrEqual(19);
  });

  it.each(files)('%s imports nothing server-only', (file) => {
    const source = readFileSync(join(process.cwd(), file), 'utf8');
    const specs = [...source.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1] as string);
    for (const spec of specs) {
      expect(spec).not.toBe('server-only');
      expect(spec).not.toMatch(/^@\/lib\/(?:adapters|container|env\/server|hash)/);
      expect(spec).not.toMatch(/^libphonenumber-js\/(?:max|mobile)$/);
      expect(spec).not.toBe('libphonenumber-js');
      expect(spec).not.toMatch(/^node:/);
      expect(spec).not.toBe('@/lib/domain/enquiry/guards');
    }
    expect(source).not.toContain('dangerouslySetInnerHTML');
    expect(source).not.toMatch(/console\.(log|info|debug)\(/);
  });

  it('the phone field uses the min metadata and the Turnstile field imports the action helper directly', () => {
    expect(readFileSync(join(process.cwd(), 'src/components/forms/phone-field.tsx'), 'utf8')).toContain('"libphonenumber-js/min"');
    expect(readFileSync(join(process.cwd(), 'src/components/forms/turnstile-field.tsx'), 'utf8')).toContain('"@/lib/domain/enquiry/turnstile-action"');
  });
});
