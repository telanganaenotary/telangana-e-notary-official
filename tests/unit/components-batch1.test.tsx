import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { StatutoryNote } from '@/components/compliance/statutory-note';
import { NotarisationNotice } from '@/components/compliance/notarisation-notice';
import { Accordion } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { RadioGroup } from '@/components/ui/radio-group';
import { Select } from '@/components/ui/select';
import { TextArea } from '@/components/ui/textarea';
import { FeeGuidance, formatFeeAmount } from '@/components/services/fee-guidance';
import { PausedNotice } from '@/components/services/paused-notice';
import { RequiredProofs } from '@/components/services/required-proofs';
import { ServiceCard } from '@/components/services/service-card';
import { ServiceDescription } from '@/components/services/service-description';
import { ServiceFaq } from '@/components/services/service-faq';
import { ServiceHero } from '@/components/services/service-hero';
import { servicesStatic } from '@/content/en/services-static';
import { SERVICES_FALLBACK } from '@/data/services-fallback';
import type { FeeLine } from '@/lib/domain/services/content-schema';

const html = renderToStaticMarkup;
const ui = servicesStatic.ui;

describe('form primitives', () => {
  it('TextArea and Select receive FieldControlProps from Field', () => {
    const out = html(
      <Field id="notes" label="Notes" error="Too long" hint="Short">
        {(c) => <TextArea {...c} />}
      </Field>,
    );
    expect(out).toContain('<textarea');
    expect(out).toContain('aria-invalid="true"');
    expect(out).toContain('aria-describedby="notes-hint notes-error"');
    expect(out).toContain('border-border-control');
    expect(out).toContain('min-h-12');

    const sel = html(
      <Field id="d" label="District">
        {(c) => (
          <Select {...c}>
            <option value="a">A</option>
          </Select>
        )}
      </Field>,
    );
    expect(sel).toContain('<select');
    expect(sel).toContain('min-h-12');
  });

  it('RadioGroup is a fieldset with a legend, native radios, 24 px controls in 44 px rows', () => {
    const out = html(
      <RadioGroup
        id="who"
        name="who"
        legend="Who is it for?"
        defaultValue="self"
        error="Choose one"
        options={[
          { value: 'self', label: 'Myself' },
          { value: 'other', label: 'Someone else', hint: 'Details later' },
        ]}
      />,
    );
    expect(out).toMatch(/<fieldset[^>]*aria-describedby="who-error"/);
    expect(out).toContain('<legend');
    expect(out.match(/type="radio"/g)).toHaveLength(2);
    expect(out).toContain('size-6');
    expect(out).toContain('min-h-11');
    expect(out).toMatch(/value="self"[^>]*checked=""|checked=""[^>]*value="self"/);
    expect(out).toContain('aria-describedby="who-1-hint"');
  });

  it('Checkbox has a 44 px label, hint and error linked by id', () => {
    const out = html(<Checkbox id="c" name="c" label="I agree" hint="Read it" error="Required" requiredLabel="(required)" />);
    expect(out).toContain('type="checkbox"');
    expect(out).toContain('min-h-11');
    expect(out).toContain('aria-describedby="c-hint c-error"');
    expect(out).toContain('aria-invalid="true"');
    expect(out).toContain('required=""');
  });

  it('Badge shows its text', () => {
    expect(html(<Badge tone="notice">Paused</Badge>)).toContain('>Paused<');
  });

  it('Accordion is a native details/summary and needs no client code', () => {
    const out = html(<Accordion summary="Q?">A.</Accordion>);
    expect(out).toMatch(/^<details[^>]*><summary/);
    expect(out).not.toContain(' open');
    expect(html(<Accordion summary="Q?" defaultOpen>A.</Accordion>)).toContain('open=""');
    const source = readFileSync(join(process.cwd(), 'src/components/ui/accordion.tsx'), 'utf8');
    expect(source).not.toMatch(/use client/);
  });
});

describe('Breadcrumbs', () => {
  it('marks only the last item as the current page', () => {
    const out = html(
      <Breadcrumbs
        label="Breadcrumb"
        items={[
          { label: 'Home', href: '/' },
          { label: 'Services', href: '/services' },
          { label: 'Affidavit', href: '/services/affidavit' },
        ]}
      />,
    );
    expect(out).toContain('<nav aria-label="Breadcrumb"');
    expect(out).toContain('<ol');
    expect(out.match(/aria-current="page"/g)).toHaveLength(1);
    expect(out).toMatch(/aria-current="page"[^>]*>Affidavit</);
    expect(out).not.toContain('href="/services/affidavit"');
  });

  it('renders nothing for an empty trail', () => {
    expect(html(<Breadcrumbs label="x" items={[]} />)).toBe('');
  });
});

describe('compliance notes', () => {
  it('StatutoryNote uses the amber tokens and a decorative icon', () => {
    const out = html(<StatutoryNote>Text from code.</StatutoryNote>);
    expect(out).toContain('border-l-4');
    expect(out).toContain('border-amber-brand');
    expect(out).toContain('bg-amber-50');
    expect(out).toContain('text-amber-800');
    expect(out).toContain('aria-hidden="true"');
    expect(out).toContain('Text from code.');
  });

  it('NotarisationNotice wraps StatutoryNote', () => {
    const out = html(<NotarisationNotice text="Notarisation happens in person." />);
    expect(out).toContain('border-amber-brand');
    expect(out).toContain('Notarisation happens in person.');
  });
});

describe('service components', () => {
  const photo = { src: '/media/services/images/affidavit.webp', width: 2071, height: 1503 } as const;
  const cardProps = {
    serviceKey: 'affidavit',
    title: 'Affidavit',
    subLabel: 'Sworn statement',
    pausedLabel: 'Paused',
    ctaLabel: 'Browse affidavits',
    photo,
    photoAlt: 'An affidavit on stamp paper next to a passport',
  } as const;

  it('ServiceCard is one link; paused services show a badge', () => {
    const active = html(<ServiceCard {...cardProps} isActive />);
    expect(active.match(/<a /g)).toHaveLength(1);
    expect(active).toContain('href="/services/affidavit"');
    expect(active).not.toContain('Paused');
    const paused = html(<ServiceCard {...cardProps} isActive={false} />);
    expect(paused).toContain('Paused');
    expect(paused).toContain('grayscale');
    expect(paused.match(/<a /g)).toHaveLength(1);
  });

  it('ServiceCard: glass surface, inset lazy photo with alt text, metadata pill and no icon tile', () => {
    const plain = html(<ServiceCard {...cardProps} isActive tag={{ label: 'India & NRI Desk', tone: 'glass' }} />);
    expect(plain).toMatch(/<article [^>]*class="glass-card-light /);
    expect(plain).not.toContain('data-accent');
    const img = plain.match(/<img[^>]*>/)?.[0] ?? '';
    expect(img).toContain('src="/media/services/images/affidavit.webp"');
    expect(img).toContain('width="2071" height="1503"');
    expect(img).toContain('alt="An affidavit on stamp paper next to a passport"');
    expect(img).toContain('loading="lazy"');
    expect(img).toContain('decoding="async"');
    expect(img).toContain('object-cover');
    // The frame is nested inside the padding: no negative margins, 128 px (136 px from lg) high.
    expect(plain).toMatch(/<div class="relative h-32 overflow-hidden rounded-lg border [^"]*lg:h-34">/);
    expect(plain).not.toMatch(/-mx-|-mt-/);
    expect(plain).toMatch(/class="[^"]*badge-glass[^"]*">India &amp; NRI Desk<\/span>/);
    expect(plain).not.toContain('data-icon=');
    expect(plain).toContain('text-h3');
    // Secondary cue: the ActionLink recipe on a span, above a hairline.
    expect(plain).toMatch(/<span class="[^"]*text-brand-teal-dark[^"]*">Browse affidavits<svg/);
    expect(plain).toContain('border-t');

    const featured = html(<ServiceCard {...cardProps} isActive featured tag={{ label: '₹10–₹1,000', tone: 'glass', figure: true }} />);
    expect(featured).toContain('data-accent="crimson"');
    expect(featured).toMatch(/class="[^"]*badge-glass[^"]*font-mono tabular-nums[^"]*">₹10–₹1,000<\/span>/);
    // Primary cue: the solid teal-dark button recipe (white on #0F766E, 5.47:1), never #0D9488.
    expect(featured).toMatch(/<span class="[^"]*bg-brand-teal-dark text-white[^"]*">Browse affidavits<svg/);
    expect(featured).not.toMatch(/(^|\s)bg-brand-teal(\s|")/);
    expect(featured.match(/<a /g)).toHaveLength(1);

    const crimson = html(<ServiceCard {...cardProps} isActive tag={{ label: 'In-person only', tone: 'crimson' }} />);
    expect(crimson).toMatch(/class="[^"]*badge-crimson[^"]*">In-person only<\/span>/);
  });
  it('ServiceHero has one H1 and a call-back link to #request', () => {
    const out = html(
      <ServiceHero
        title="Affidavit"
        description="Short."
        turnaround="1 to 2 days"
        turnaroundLabel={ui.hero.turnaroundLabel}
        ctaLabel={ui.hero.cta}
      />,
    );
    expect(out.match(/<h1/g)).toHaveLength(1);
    expect(out).toContain('href="#request"');
    expect(out).toContain('Request a call back');
    expect(html(<ServiceHero title="t" description="d" turnaround="x" turnaroundLabel="l" ctaLabel="c" showCta={false} />)).not.toContain(
      '#request',
    );
  });

  it('ServiceDescription renders the fallback Portable Text as plain elements', () => {
    const service = SERVICES_FALLBACK['affidavit'];
    const out = html(<ServiceDescription value={service.description} />);
    expect(out).toContain('<p');
    expect(out).not.toContain('<script');
    expect(html(<ServiceDescription value={[]} />)).toBe('');
  });

  it('ServiceDescription renders headings, lists and marks', () => {
    const out = html(
      <ServiceDescription
        value={[
          { _type: 'block', _key: 'a', style: 'h3', markDefs: [], children: [{ _type: 'span', _key: 'a1', text: 'Head', marks: [] }] },
          {
            _type: 'block',
            _key: 'b',
            style: 'normal',
            listItem: 'bullet',
            level: 1,
            markDefs: [],
            children: [{ _type: 'span', _key: 'b1', text: '<b>x</b>', marks: ['strong'] }],
          },
        ]}
      />,
    );
    expect(out).toContain('<h3');
    expect(out).toContain('<ul');
    expect(out).toContain('<strong>&lt;b&gt;x&lt;/b&gt;</strong>');
  });

  it('FeeGuidance lists each fee line with an explicit payee and amount, and the static note', () => {
    const lines: FeeLine[] = [
      { label: 'Stamp value', payableTo: 'government', amountType: 'actuals' },
      { label: 'Service charge', payableTo: 'operator', amountType: 'on_request', note: 'Confirmed first' },
      { label: 'Drafting', payableTo: 'operator', amountType: 'from', amountMin: 100000 },
    ];
    const out = html(<FeeGuidance lines={lines} serviceNote="Note." feeNote={servicesStatic.feeNote} dict={ui.fees} />);
    // PAGE_PLAN-10: a labelled list (the 3-column table wrapped every cell in the 400 px panel).
    expect(out).toContain(`<ul aria-label="${ui.fees.caption}"`);
    expect(out.match(/<li /g)).toHaveLength(3);
    expect(out.match(new RegExp(`<dt[^>]*>${ui.fees.columns.paidTo}</dt>`, 'g'))).toHaveLength(3);
    expect(out.match(new RegExp(`<dt[^>]*>${ui.fees.columns.amount}</dt>`, 'g'))).toHaveLength(3);
    expect(out).toContain('The government department');
    expect(out).toContain('At actuals');
    expect(out).toContain('Shared when we call you back');
    expect(out).toContain('From ₹1,00,000');
    expect(out).toContain(servicesStatic.feeNote.slice(0, 40));
    expect(out).toContain('Note.');
  });

  it('FeeGuidance with no lines still shows the static note and no list', () => {
    const out = html(<FeeGuidance lines={[]} feeNote={servicesStatic.feeNote} dict={ui.fees} />);
    expect(out).not.toContain('<ul');
    expect(out).toContain('Secure online payment via Razorpay link sent after consultation and scope confirmation.');
  });

  it('formatFeeAmount covers every amount type', () => {
    const a = ui.fees.amount;
    const base = { label: 'x', payableTo: 'government' } as const;
    expect(formatFeeAmount({ ...base, amountType: 'fixed', amountMin: 1250000 }, a)).toBe('₹12,50,000');
    expect(formatFeeAmount({ ...base, amountType: 'range', amountMin: 500, amountMax: 2000 }, a)).toBe('₹500 to ₹2,000');
    expect(formatFeeAmount({ ...base, amountType: 'range', amountMin: 500 }, a)).toBe('From ₹500');
    expect(formatFeeAmount({ ...base, amountType: 'range' }, a)).toBe(a.onRequest);
    expect(formatFeeAmount({ ...base, amountType: 'fixed' }, a)).toBe(a.onRequest);
    expect(formatFeeAmount({ ...base, amountType: 'from' }, a)).toBe(a.onRequest);
    expect(formatFeeAmount({ ...base, amountType: 'actuals' }, a)).toBe(a.actuals);
  });

  it('RequiredProofs lists necessity in words and the originals reminder', () => {
    const out = html(
      <RequiredProofs
        proofs={[
          { label: 'Photo ID', necessity: 'usually' },
          { label: 'Old deed', necessity: 'if_applicable', note: 'If any' },
        ]}
        reminder={servicesStatic.proofsReminder}
        dict={ui.proofs}
      />,
    );
    expect(out).toContain('Usually needed');
    expect(out).toContain('If applicable');
    expect(out).toContain('Documents are verified and shared securely with our team after your callback \u2014 do not enter ID numbers or upload files in this enquiry form.');
    expect(html(<RequiredProofs proofs={[]} reminder="r" dict={ui.proofs} />)).toBe('');
  });

  it('ServiceFaq uses native details and hides when empty', () => {
    const out = html(
      <ServiceFaq
        heading={ui.faqHeading}
        faqs={[
          { question: 'Q1?', answer: 'A1' },
          { question: 'Q2?', answer: 'A2' },
        ]}
      />,
    );
    expect(out.match(/<details/g)).toHaveLength(2);
    expect(out).toContain(ui.faqHeading);
    expect(html(<ServiceFaq heading="h" faqs={[]} />)).toBe('');
  });

  it('PausedNotice shows the CMS message, else the default', () => {
    expect(html(<PausedNotice message="Back on Monday." dict={ui.paused} />)).toContain('Back on Monday.');
    const fallback = html(<PausedNotice message="  " dict={ui.paused} />);
    expect(fallback).toContain(ui.paused.defaultMessage);
    expect(fallback).toContain(ui.paused.title);
    expect(fallback).toContain('role="status"');
  });
});

describe('Batch 1 import boundaries', () => {
  const files = [
    'src/components/analytics/analytics.tsx',
    'src/components/analytics/ga-consent-default.tsx',
    'src/components/analytics/web-vitals.tsx',
    'src/components/compliance/bci-acknowledgement-gate.tsx',
    'src/components/services/service-description.tsx',
    'src/components/services/fee-guidance.tsx',
    'src/lib/analytics/events.ts',
    'src/lib/analytics/track.ts',
  ];

  it.each(files)('%s imports no adapters, server env, container or Studio code', (file) => {
    const source = readFileSync(join(process.cwd(), file), 'utf8');
    expect(source).not.toMatch(/@\/lib\/(?:adapters|env\/server|container)/);
    expect(source).not.toMatch(/from ['"](?:sanity|next-sanity\/studio|styled-components)['"]/);
    expect(source).not.toMatch(/server-only/);
  });

  it('the BCI gate keeps acceptance in sessionStorage only', () => {
    const source = readFileSync(join(process.cwd(), 'src/components/compliance/bci-acknowledgement-gate.tsx'), 'utf8');
    expect(source).toContain('sessionStorage');
    expect(source).not.toMatch(/localStorage|document\.cookie/);
  });
});
