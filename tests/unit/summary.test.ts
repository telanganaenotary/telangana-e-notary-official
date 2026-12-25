import { describe, expect, it } from 'vitest';
import { consentNoticeText } from '@/lib/domain/enquiry/notice';
import { buildEnquiryRecord } from '@/lib/domain/enquiry/record';
import { newEnquiryRef } from '@/lib/domain/enquiry/reference';
import { MAILTO_BODY_MAX_CHARS, SUMMARY_MAX_CHARS, toMailtoBody, toSummary } from '@/lib/domain/enquiry/summary';
import { buildSummaryLines } from '@/lib/domain/enquiry/summary-lines';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';
import { PRIVACY_POLICY_VERSION } from '@/content/en/legal/versions';
import { forms } from '@/content/en/forms';
import { eBondDetails, parsed } from './helpers/enquiry-fixtures';

const NOW = new Date('2026-12-18T05:00:00Z');
const HASH = 'a'.repeat(64);

const record = (service: (typeof SERVICE_KEYS)[number] = 'affidavit') =>
  buildEnquiryRecord(parsed(service), { ref: newEnquiryRef(NOW), now: NOW, noticeTextSha256: HASH, turnstile: 'verified' });

describe('buildEnquiryRecord', () => {
  it('copies the contact, consent proof and source from the request', () => {
    const request = parsed('legal-suggestion', undefined, (p) => {
      (p.contact as Record<string, unknown>).email = 'asha@example.com';
      (p.consent as Record<string, unknown>).whatsappUpdates = true;
      (p.meta as Record<string, unknown>).utm = { source: 'google', medium: 'cpc', campaign: 'winter' };
    });
    const r = buildEnquiryRecord(request, { ref: newEnquiryRef(NOW), now: NOW, noticeTextSha256: HASH, turnstile: 'test' });
    expect(r.schemaVersion).toBe(1);
    expect(r.submittedAt).toBe('2026-12-18T05:00:00.000Z');
    expect(r.customer).toMatchObject({
      fullName: 'Asha Rao',
      phoneE164: '+919876543210',
      phoneCountry: 'IN',
      email: 'asha@example.com',
      residency: { kind: 'india', district: 'adilabad' },
    });
    expect(r.consent).toEqual({
      accepted: true,
      timestamp: '2026-12-18T05:00:00.000Z',
      policyVersion: PRIVACY_POLICY_VERSION,
      noticeTextSha256: HASH,
      whatsappOptIn: true,
      bciAcknowledged: true,
    });
    expect(r.source).toEqual({ path: '/services/affidavit', utmSource: 'google', utmMedium: 'cpc', utmCampaign: 'winter' });
    expect(r.turnstile).toBe('test');
    expect(r.payload).toBe(request.details);
  });

  it('leaves out an absent email and UTM, and records no BCI acknowledgement for other services', () => {
    const r = record('affidavit');
    expect(r.customer).not.toHaveProperty('email');
    expect(r.source).toEqual({ path: '/services/affidavit' });
    expect(r.consent.bciAcknowledged).toBe(false);
  });
});

describe('summary lines', () => {
  it.each(SERVICE_KEYS)('%s: every line has a label and a value, with no markup', (service) => {
    const lines = buildSummaryLines(parsed(service));
    expect(lines.length).toBeGreaterThan(6);
    for (const line of lines) {
      expect(line.label.length).toBeGreaterThan(0);
      expect(line.value.length).toBeGreaterThan(0);
    }
    const text = toSummary(record(service));
    expect(text).not.toMatch(/[<>]/);
    expect(text.split('\n')[0]).toMatch(/^Reference: TEN-/);
  });

  it('starts with the contact block and formats the phone internationally', () => {
    const text = toSummary(record());
    expect(text).toContain('Name: Asha Rao');
    expect(text).toContain('Phone: +91 98765 43210');
    expect(text).toContain('Location: Adilabad');
    expect(text).toContain('Preferred contact: Call');
  });

  it('describes an NRI by country, time zone and call-back window', () => {
    const lines = buildSummaryLines(
      parsed('affidavit', undefined, (p) => {
        p.contact = {
          ...(p.contact as object),
          phone: { country: 'AE', national: '050 123 4567' },
          residency: { kind: 'abroad', country: 'AE', timeZone: 'Asia/Dubai', callbackWindowIst: '16-19' },
        };
      }),
    );
    expect(lines.find((l) => l.label === 'Location')?.value).toBe('AE (Asia/Dubai), call back 16-19 IST');
  });

  it('lists each drafting party on one line, with the relation and age', () => {
    const lines = buildSummaryLines(parsed('document-drafting'));
    expect(lines.find((l) => l.label === 'Parties')?.value).toBe('2');
    expect(lines.find((l) => l.label === 'First party')?.value).toBe('Ravi Kumar, S/o Ramesh Kumar, age 45, 5-6-7 Station Road, Mancherial');
    expect(lines.find((l) => l.label === 'Second party')?.value).toBe('Lakshmi Devi, W/o Suresh Rao, age 38, 12-3 Market Street, Sirpur Kagaznagar');
  });

  it.each(['e-bond-paper', 'notarise-now', 'document-drafting', 'affidavit', 'meeseva-application', 'advocate-notice', 'pan-card'] as const)(
    '%s ends with the delivery choice',
    (service) => {
      const lines = buildSummaryLines(parsed(service));
      expect(lines.at(-1)?.label).toBe('Delivery');
      expect(lines.filter((l) => l.label === 'Delivery')).toHaveLength(1);
    },
  );

  it.each(['legal-suggestion', 'hire-an-advocate'] as const)('%s has no delivery line', (service) => {
    expect(buildSummaryLines(parsed(service)).some((l) => l.label === 'Delivery')).toBe(false);
  });

  describe('e-bond-paper: every denomination and buyer branch', () => {
    const lineValue = (details: Record<string, unknown>, label: string) =>
      buildSummaryLines(parsed('e-bond-paper', details)).find((l) => l.label === label)?.value;

    it('preset', () => {
      expect(lineValue(eBondDetails(), 'Denomination')).toBe('Rs. 100');
    });
    it('other amount', () => {
      expect(lineValue(eBondDetails({ denomination: { kind: 'other', amountInr: 750 } }), 'Denomination')).toBe('Other: Rs. 750');
    });
    it('help me decide', () => {
      expect(lineValue(eBondDetails({ denomination: { kind: 'help_me_decide' } }), 'Denomination')).toBe('Help me decide');
    });
    it('leaves out the optional document type and purpose when blank', () => {
      const d = eBondDetails();
      const stamp = { ...(d.stamp as Record<string, unknown>) };
      delete stamp.documentType;
      delete stamp.purpose;
      const details = { ...d, stamp };
      expect(lineValue(details, 'Document type')).toBeUndefined();
      expect(lineValue(details, 'Purpose')).toBeUndefined();
      expect(lineValue(eBondDetails(), 'Document type')).toBeDefined();
    });
    it.each([
      ['soft_copy_and_doorstep', 'Soft copy + doorstep delivery by India Post (delivery charges extra)'],
      ['soft_copy_only', 'Soft copy only'],
    ])('delivery %s', (delivery, label) => {
      expect(lineValue({ ...eBondDetails(), delivery }, 'Delivery')).toBe(label);
    });
    it('another individual', () => {
      const d = { ...eBondDetails(), purchaseFor: { kind: 'another_individual', whomName: 'Ravi Kumar', whomAddress: '5-6-7 Station Road, Mancherial' } };
      expect(lineValue(d, 'Whom (name)')).toBe('Ravi Kumar');
    });
    it('organisation', () => {
      const d = {
        ...eBondDetails(),
        purchaseFor: {
          kind: 'organisation',
          organisationName: 'Sri Sai Traders',
          representativeName: 'Ravi Kumar',
          representativeDesignation: 'Partner',
          organisationAddress: '5-6-7 Station Road, Mancherial',
        },
      };
      expect(lineValue(d, 'Representative')).toBe('Ravi Kumar, Partner');
    });
  });

  it('describes the advocate public notice and the legal notice', () => {
    const publicNotice = buildSummaryLines(
      parsed('advocate-notice', {
        bciAcknowledged: true,
        advocateReviewAcknowledged: true,
        parties: [{ fullName: 'Asha Rao', relation: 'daughter_of', relativeName: 'Venkat Rao', age: 41, address: '2-4-6 Main Road, Adilabad' }],
        notice: { kind: 'public_notice', topic: 'name_change', publication: 'both', district: 'Adilabad', briefFacts: 'Change of name after marriage, published in two dailies.' },
        delivery: 'soft_copy_only',
      }),
    );
    expect(publicNotice.find((l) => l.label === 'Notice type')?.value).toBe('Public notice');
    expect(publicNotice.find((l) => l.label === 'Parties')?.value).toBe('1');
    expect(publicNotice.find((l) => l.label === 'First party')?.value).toBe('Asha Rao, D/o Venkat Rao, age 41, 2-4-6 Main Road, Adilabad');
    const legal = buildSummaryLines(parsed('advocate-notice'));
    expect(legal.find((l) => l.label === 'Notice type')?.value).toBe('Legal notice');
    expect(legal.find((l) => l.label === 'Second party')?.value).toBe('Ravi Kumar, S/o Ramesh Kumar, age 45, 5-6-7 Station Road, Mancherial');
  });
});

describe('toSummary', () => {
  it('omits Reference and Submitted when there is no reference yet (a 429)', () => {
    const text = toSummary({ summary: [{ label: 'Name', value: 'Asha' }] });
    expect(text).toBe('Name: Asha');
  });

  it('includes the submission time when given', () => {
    expect(toSummary({ submittedAt: '2026-12-18T05:00:00.000Z', summary: [] })).toBe('Submitted: 2026-12-18T05:00:00.000Z');
  });

  it('strips angle brackets so no markup survives', () => {
    expect(toSummary({ summary: [{ label: 'Notes', value: '<script>alert(1)</script>' }] })).toBe('Notes: scriptalert(1)/script');
  });

  it('stays within 3,000 characters and says it was cut', () => {
    const text = toSummary({ summary: [{ label: 'Facts', value: 'x'.repeat(5000) }] });
    expect(text.length).toBeLessThanOrEqual(SUMMARY_MAX_CHARS);
    expect(text.endsWith('[Summary cut short]')).toBe(true);
  });

  it('never splits a surrogate pair when cutting', () => {
    const text = toSummary({ summary: [{ label: 'Facts', value: '\u{1F600}'.repeat(3000) }] });
    expect(text.length).toBeLessThanOrEqual(SUMMARY_MAX_CHARS);
    expect(() => encodeURIComponent(text)).not.toThrow();
  });

  it('replaces a lone surrogate so it can be URL-encoded', () => {
    const text = toSummary({ summary: [{ label: 'Notes', value: 'a\uD800b' }] });
    expect(() => encodeURIComponent(text)).not.toThrow();
  });
});

describe('toMailtoBody', () => {
  it('returns a short summary URL-encoded and unchanged', () => {
    expect(toMailtoBody('Name: Asha\nPhone: +91 98765 43210')).toBe(encodeURIComponent('Name: Asha\nPhone: +91 98765 43210'));
  });

  it('cuts a long summary to 1,800 encoded characters and asks the reader to paste the rest', () => {
    const body = toMailtoBody('Name: Asha Rao\n'.repeat(400));
    expect(body.length).toBeLessThanOrEqual(MAILTO_BODY_MAX_CHARS);
    expect(decodeURIComponent(body)).toContain('paste the rest');
  });

  it('counts the encoded size for Telugu text (9 characters per letter)', () => {
    const body = toMailtoBody('\u0C05\u0C06'.repeat(500));
    expect(body.length).toBeLessThanOrEqual(MAILTO_BODY_MAX_CHARS);
    expect(decodeURIComponent(body)).toContain('paste the rest');
  });

  it('does not throw on a lone surrogate', () => {
    expect(() => toMailtoBody('a\uD83Db'.repeat(1000))).not.toThrow();
  });
});

describe('consentNoticeText', () => {
  it('joins the notice and both labels, so a copy change changes the hash input', () => {
    const text = consentNoticeText(forms.consent);
    expect(text.startsWith('How we use your details. We use your name')).toBe(true);
    expect(text).toContain(forms.consent.privacyLabel);
    expect(text.endsWith(forms.consent.whatsappLabel)).toBe(true);
    expect(text).not.toMatch(/[*\[\]]/); // no markdown markers: links and bold are markup
  });
});
