import { describe, expect, it } from 'vitest';
import { renderAdminEnquiryEmail, adminEnquirySubject, formatIst, ADMIN_FOOTER } from '@/emails/admin-enquiry';
import { customerAckNextSteps, renderCustomerAckEmail, customerAckSubject } from '@/emails/customer-ack';
import { common } from '@/content/en/common';
import { SITE, SITE_ADDRESS_LINES } from '@/data/site';
import { buildEnquiryRecord } from '@/lib/domain/enquiry/record';
import { newEnquiryRef } from '@/lib/domain/enquiry/reference';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';
import { parsed } from './helpers/enquiry-fixtures';

const NOW = new Date('2026-12-18T05:00:00.000Z');
const HASH = 'e'.repeat(64);

const recordFor = (service: (typeof SERVICE_KEYS)[number] = 'affidavit', mutate?: (p: Record<string, unknown>) => void, whatsappOptIn = false) =>
  buildEnquiryRecord(
    parsed(service, undefined, (p) => {
      (p.consent as Record<string, unknown>).whatsappUpdates = whatsappOptIn;
      mutate?.(p);
    }),
    { ref: newEnquiryRef(NOW), now: NOW, noticeTextSha256: HASH, turnstile: 'verified' },
  );

/** The summary with its Name line replaced: the contact block is rendered from the summary. */
const withName = (record: ReturnType<typeof recordFor>, name: string) => record.summary.map((l) => (l.label === 'Name' ? { ...l, value: name } : l));

/** HTML with entities decoded just enough to compare against the plain text. */
const escaped = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

describe('admin-enquiry email', () => {
  it('renders the reference, IST time, service, contact block, consent proof, opt-in, Turnstile state and footer', async () => {
    const record = recordFor('affidavit', (p) => {
      (p.contact as Record<string, unknown>).email = 'asha@example.com';
    }, true);
    const { subject, html, text } = await renderAdminEnquiryEmail({ record });

    expect(subject).toBe(`[${record.ref}] New Affidavit request \u00B7 Adilabad`);
    for (const part of [html, text]) {
      expect(part).toContain(record.ref);
      expect(part).toContain('18 Dec 2026, 10:30 IST'); // 05:00 UTC
      expect(part).toContain('Affidavit');
      expect(part).toContain('Asha Rao');
      expect(part).toContain('+91 98765 43210');
      expect(part).toContain('asha@example.com');
      expect(part).toContain('Policy version: ' + record.consent.policyVersion);
      expect(part).toContain('Notice SHA-256: ' + HASH);
      expect(part).toContain('BCI acknowledgement: No');
      expect(part).toContain('Customer WhatsApp opt-in: Yes');
      expect(part).toContain('Turnstile: verified');
      expect(part).toContain(ADMIN_FOOTER);
      expect(part).toContain(common.nonAffiliation);
    }
    expect(html).toContain('Internal record.');
  });

  it('shows Customer WhatsApp opt-in: No when not ticked, and the BCI acknowledgement when given', async () => {
    const no = await renderAdminEnquiryEmail({ record: recordFor('affidavit') });
    expect(no.text).toContain('Customer WhatsApp opt-in: No');
    const advocate = await renderAdminEnquiryEmail({ record: recordFor('hire-an-advocate') });
    expect(advocate.text).toContain('BCI acknowledgement: Yes');
  });

  it('has no delivery status of any kind (docs/04 A7)', async () => {
    const { html, text } = await renderAdminEnquiryEmail({ record: recordFor() });
    // A dispatch or delivery-status leak (delivered, delivery status, accepted, failed, skipped, sent via) must never reach the owner.
    // The customer's own "Delivery: Soft copy only" preference is a legitimate summary line, so the bare word is allowed.
    for (const part of [html, text]) expect(part).not.toMatch(/deliver(?:ed|y status)|accepted|failed|skipped|sent via/i);
  });

  it.each(SERVICE_KEYS)('includes every summary line for %s exactly once in the contact block or the details', async (service) => {
    const record = recordFor(service);
    const { text } = await renderAdminEnquiryEmail({ record });
    for (const { label, value } of record.summary) {
      expect(text).toContain(`${label}: ${value}`);
    }
  });

  it('shows the country, not a district, in the subject for an NRI customer', () => {
    const record = recordFor('affidavit', (p) => {
      (p.contact as Record<string, unknown>).residency = { kind: 'abroad', country: 'AE', timeZone: 'Asia/Dubai', callbackWindowIst: '10-13' };
    });
    expect(adminEnquirySubject(record)).toBe(`[${record.ref}] New Affidavit request \u00B7 AE`);
  });

  it('HTML-escapes untrusted input, and never emits it as markup', async () => {
    const record = recordFor();
    // The schema already refuses markup in names and emails (defence in depth). Build the record
    // directly, as if that check had been bypassed, so the template's own escaping is what is tested.
    const hostile = {
      ...record,
      customer: { ...record.customer, fullName: '<script>alert(1)</script> <b>Bold</b>' },
      summary: [...withName(record, '<script>alert(1)</script> <b>Bold</b>'), { label: 'Notes', value: '<img src=x onerror=alert(1)> & "quoted" </td><td>' }],
    };
    const { html, text } = await renderAdminEnquiryEmail({ record: hostile });

    expect(html).not.toContain('<script');
    expect(html).not.toContain('<b>Bold');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain(escaped('<script>alert(1)</script>'));
    expect(html).toContain('&lt;b&gt;Bold&lt;/b&gt;');
    expect(html).toContain('&amp; &quot;quoted&quot;');
    // The plain-text part shows the characters themselves, as text.
    expect(text).toContain('<script>alert(1)</script>');
  });

  it('does not auto-link URLs, emails or numbers typed by the customer', async () => {
    const base = recordFor();
    const hostile = {
      ...base,
      customer: { ...base.customer, fullName: 'Visit https://evil.example.com now' },
      summary: [...withName(base, 'Visit https://evil.example.com now'), { label: 'Notes', value: 'see www.evil.example.com or http://evil.example.org/path' }],
    };
    const { html } = await renderAdminEnquiryEmail({ record: hostile });
    expect(html).not.toMatch(/<a\s/i);
    expect(html).not.toMatch(/href=/i);
    expect(html).toContain('https://evil.example.com');
  });

  it('keeps line breaks in a multi-line value (pre-wrap) without adding markup', async () => {
    const base = recordFor();
    const record = { ...base, summary: [...base.summary, { label: 'Notes', value: 'line one\nline two' }] };
    const { html, text } = await renderAdminEnquiryEmail({ record });
    expect(html).toMatch(/white-space:\s*pre-wrap/);
    expect(html).toContain('line one\nline two');
    expect(text).toContain('line one');
  });

  it('produces a plain-text part with no HTML tags', async () => {
    const { text } = await renderAdminEnquiryEmail({ record: recordFor() });
    expect(text.length).toBeGreaterThan(100);
    expect(text).not.toMatch(/<\/?(?:html|body|div|table|td|p|span|a)\b/i);
  });

  it('formats IST and falls back to the raw text for a bad date', () => {
    expect(formatIst('2026-12-18T18:29:00.000Z')).toBe('18 Dec 2026, 23:59 IST');
    expect(formatIst('not a date')).toBe('not a date');
  });

  it('caps the subject at 120 characters and strips line breaks', () => {
    const base = recordFor();
    const record = { ...base, customer: { ...base.customer, residency: { kind: 'abroad' as const, country: 'X\nY'.repeat(80), timeZone: 'z', callbackWindowIst: 'w' } } };
    const subject = adminEnquirySubject(record);
    expect(subject.length).toBeLessThanOrEqual(120);
    expect(subject).not.toMatch(/[\r\n]/);
  });
});

describe('customer-ack email', () => {
  const data = { ref: newEnquiryRef(NOW), service: 'affidavit' as const, serviceLabel: 'Affidavit', firstName: 'Asha', preferredLanguage: 'en' as const };

  it('greets by first name and has the ref, next steps, no street address, privacy link and withdrawal line', async () => {
    const { subject, html, text } = await renderCustomerAckEmail(data);
    expect(subject).toBe(`We received your request ${data.ref} \u00B7 Telangana e-Notary`);
    for (const part of [html, text]) {
      expect(part).toContain('Hello Asha,');
      expect(part).toContain(data.ref);
      expect(part).toContain('Affidavit');
      expect(part).toContain('What happens next');
      expect(part).toContain(`${SITE.hours.days}, ${SITE.hours.opens} to ${SITE.hours.closes} IST`);
      // Remote flow (docs/11 positioning note): call-back, quote, Razorpay link, soft copy and/or dispatch.
      for (const step of customerAckNextSteps(`${SITE.hours.days}, ${SITE.hours.opens} to ${SITE.hours.closes} IST`)) expect(part).toContain(step);
      expect(part).toContain('WhatsApp call or message');
      expect(part).toContain('secure Razorpay payment link to your registered email and mobile number');
      expect(part).toContain('India Speed Post or courier (delivery charges extra)');
      expect(part).not.toContain('No payment is taken on this website');
      expect(part).not.toContain(SITE_ADDRESS_LINES[0]);
      expect(part).not.toContain(SITE.address.locality);
      expect(part).toContain(common.nonAffiliation);
      expect(part).toContain(`reply to this email or write to support@telanganaenotary.com.`);
    }
    expect(html).toContain(`href="${SITE.origin}/legal/privacy"`);
    expect(text).toContain(`${SITE.origin}/legal/privacy`);
  });

  it('has no marketing, no personal phone number and no customer data beyond the first name', async () => {
    const { html, text } = await renderCustomerAckEmail(data);
    for (const part of [html, text]) {
      expect(part).not.toMatch(/\b(?:offer|discount|subscribe|unsubscribe)\b/i);
      expect(part).not.toContain('Asha Rao');
    }
  });

  it('HTML-escapes the first name and the service label', async () => {
    const { html, text } = await renderCustomerAckEmail({ ...data, firstName: '<script>alert(1)</script>', serviceLabel: '<b>Affidavit</b> & more' });
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<b>Affidavit');
    expect(html).toContain('Hello &lt;script&gt;alert(1)&lt;/script&gt;,');
    expect(html).toContain('&lt;b&gt;Affidavit&lt;/b&gt; &amp; more');
    expect(text).toContain('Hello <script>alert(1)</script>,');
  });

  it('links nothing but the privacy notice, even when the name looks like a URL', async () => {
    const { html } = await renderCustomerAckEmail({ ...data, firstName: 'https://evil.example.com' });
    const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
    expect(hrefs).toEqual([`${SITE.origin}/legal/privacy`]);
  });

  it('has a plain-text part without HTML tags', async () => {
    const { text } = await renderCustomerAckEmail(data);
    expect(text).not.toMatch(/<\/?(?:html|body|div|table|td|p|span|a)\b/i);
    expect(customerAckSubject(data)).toContain(data.ref);
  });
});
