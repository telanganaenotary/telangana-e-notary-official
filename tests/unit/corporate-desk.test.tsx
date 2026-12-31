import { describe, expect, it } from 'vitest';
import { corporateDesk } from '@/content/en/corporate-desk';
import { common } from '@/content/en/common';
import { SITE } from '@/data/site';
import { renderAdminEnquiryEmail } from '@/emails/admin-enquiry';
import { renderCustomerAckEmail } from '@/emails/customer-ack';
import { buildEnquiryRecord } from '@/lib/domain/enquiry/record';
import { newEnquiryRef } from '@/lib/domain/enquiry/reference';
import { AnyEnquiryRequest, CORPORATE_DESK_SERVICE, EnquiryRequest } from '@/lib/domain/enquiry/schema';
import { enquiryServiceLabel } from '@/lib/domain/enquiry/service-label';
import { corporateDeskMetadata } from '@/lib/seo/metadata';
import { absoluteUrl, allPublicPaths } from '@/lib/seo/urls';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';
import { DETAILS, envelope } from './helpers/enquiry-fixtures';

const NOW = new Date('2026-12-18T05:00:00.000Z');
const HASH = 'a'.repeat(64);

const corporateDetails = (patch: Record<string, unknown> = {}) => ({
  companyName: 'Sai Constructions Pvt Ltd',
  roleDepartment: 'procurement_sales',
  requirementCategory: 'tenders_gem_psu',
  city: 'Hyderabad',
  requirement: 'Notarised power of attorney and a non-blacklisting affidavit for a GeM bid closing next week.',
  ...patch,
});

const corporatePayload = (details: Record<string, unknown> = corporateDetails(), contactPatch: Record<string, unknown> = { email: 'procurement@example.com' }) => {
  const base = envelope() as Record<string, unknown>;
  return {
    ...base,
    contact: { ...(base.contact as Record<string, unknown>), ...contactPatch },
    meta: { ...(base.meta as Record<string, unknown>), sourcePath: '/corporate-desk' },
    service: CORPORATE_DESK_SERVICE,
    details,
  };
};

describe('enquiry schema backward compatibility', () => {
  it('still accepts every existing retail payload, through both unions', () => {
    for (const service of SERVICE_KEYS) {
      expect(AnyEnquiryRequest.safeParse({ ...envelope(), service, details: DETAILS[service]() }).success, service).toBe(true);
      const result = EnquiryRequest.safeParse({ ...envelope(), service, details: DETAILS[service]() });
      expect(result.success, service).toBe(true);
    }
  });

  it('accepts a corporate-desk payload with the work email', () => {
    const result = AnyEnquiryRequest.safeParse(corporatePayload());
    expect(result.success).toBe(true);
  });

  it('accepts a corporate-desk payload without the optional city', () => {
    const { city: _city, ...details } = corporateDetails();
    void _city;
    expect(AnyEnquiryRequest.safeParse(corporatePayload(details)).success).toBe(true);
  });

  it('requires the work email on a corporate-desk enquiry only', () => {
    const result = AnyEnquiryRequest.safeParse(corporatePayload(corporateDetails(), {}));
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues.map((issue) => issue.path.join('.'))).toContain('contact.email');
  });

  it('rejects an unknown role, an unknown category, a missing company and unknown keys', () => {
    expect(AnyEnquiryRequest.safeParse(corporatePayload(corporateDetails({ roleDepartment: 'ceo' }))).success).toBe(false);
    expect(AnyEnquiryRequest.safeParse(corporatePayload(corporateDetails({ requirementCategory: 'tax' }))).success).toBe(false);
    expect(AnyEnquiryRequest.safeParse(corporatePayload(corporateDetails({ companyName: '' }))).success).toBe(false);
    expect(AnyEnquiryRequest.safeParse(corporatePayload(corporateDetails({ gstin: 'X' }))).success).toBe(false);
  });

  it('keeps the original union at the nine core services and rejects the desk there', () => {
    expect(EnquiryRequest.options).toHaveLength(9);
    expect(EnquiryRequest.safeParse(corporatePayload()).success).toBe(false);
    expect(SERVICE_KEYS).toHaveLength(9);
    expect((SERVICE_KEYS as readonly string[]).includes(CORPORATE_DESK_SERVICE)).toBe(false);
  });
});

describe('corporate enquiry emails', () => {
  const recordOf = () => {
    const request = AnyEnquiryRequest.parse(corporatePayload());
    return buildEnquiryRecord(request, { ref: newEnquiryRef(NOW), now: NOW, noticeTextSha256: HASH, turnstile: 'verified' });
  };

  it('shows company, role, requirement category and city in the admin alert next to the reference', async () => {
    const record = recordOf();
    const { subject, html, text } = await renderAdminEnquiryEmail({ record });
    expect(subject).toContain(record.ref);
    expect(subject).toContain('Corporate Legal Desk');
    for (const part of [html, text]) {
      expect(part).toContain(record.ref);
      expect(part).toContain('Company: Sai Constructions Pvt Ltd');
      expect(part).toContain('Role / department: Procurement / Sales');
      expect(part).toContain(part === html ? 'Requirement category: Government Tenders, GeM &amp; PSU Paperwork' : 'Requirement category: Government Tenders, GeM & PSU Paperwork');
      expect(part).toContain('City: Hyderabad');
    }
  });

  it('keeps the customer confirmation on the shared template, without a street address', async () => {
    const record = recordOf();
    expect(record.service).toBe(CORPORATE_DESK_SERVICE);
    const { html, text } = await renderCustomerAckEmail({
      ref: record.ref,
      service: record.service,
      serviceLabel: enquiryServiceLabel(record.service),
      firstName: 'Asha',
      preferredLanguage: 'en',
    });
    for (const part of [html, text]) {
      expect(part).toContain('We received your request for Corporate Legal Desk.');
      expect(part).not.toContain(SITE.address.streetAddress);
    }
  });

  it('labels core services as before', () => {
    expect(enquiryServiceLabel('affidavit')).toBe(common.serviceLabels.affidavit);
  });
});

describe('/corporate-desk content and metadata', () => {
  const allText = JSON.stringify(corporateDesk);

  it('has a 50 to 60 character | title, a 135 to 155 character description, indexable robots and the canonical URL', () => {
    const metadata = corporateDeskMetadata();
    const title = common.meta.titleTemplate.replace('%s', corporateDesk.meta.title);
    expect(title).toContain(' | ');
    expect(title.length).toBeGreaterThanOrEqual(50);
    expect(title.length).toBeLessThanOrEqual(60);
    expect(corporateDesk.meta.description.length).toBeGreaterThanOrEqual(135);
    expect(corporateDesk.meta.description.length).toBeLessThanOrEqual(155);
    // No page-level override: the (site) root layout's { index: true, follow: true } applies.
    expect(metadata.robots).toBeUndefined();
    expect(allPublicPaths()).toContain('/corporate-desk');
    expect(String(metadata.alternates?.canonical)).toBe(absoluteUrl('/corporate-desk'));
    expect(metadata.openGraph).toMatchObject({ type: 'website', url: absoluteUrl('/corporate-desk') });
  });

  it('makes no online or remote notarisation claim and states in-person notarisation', () => {
    // The two denials ("no online or remote notarisation") are the only allowed mentions.
    const withoutDenials = allText.replace(/There is no online or remote notarisation\./g, '').replace(/We do not offer online or remote notarisation\./g, '');
    expect(withoutDenials).not.toMatch(/(online|remote|virtual) notaris|notaris\w* (online|remotely)/i);
    expect(allText).toContain('in person before a Notary appointed under the Notaries Act, 1952');
    expect(allText).toMatch(/No\. Every notarial act is completed in person/);
  });

  it('has no superlatives, ratings, testimonials or lawyer-marketing phrases', () => {
    expect(allText).not.toMatch(/\b(best|top|expert|guaranteed|cheapest|number one|no\.\s?1|100%)\b/i);
    expect(allText).not.toMatch(/\b(testimonials?|rated|star ratings?|client reviews?|corporate lawyers?|legal advice for corporate|discount|retainer)\b/i);
  });

  it('has no invented Hyderabad street address and states the coverage', () => {
    expect(allText).not.toMatch(/Hyderabad[^"]*\b(road|street|nagar|colony|plot|flat|floor|hitech|banjara|jubilee|gachibowli)\b/i);
    expect(allText).not.toMatch(/\b\d{1,3}-\d{1,3}-\d{1,4}\b/);
    expect(allText).toContain('Hyderabad and across Telangana');
  });

  it('takes the support hours from the SITE constant', () => {
    const hours = `${SITE.hours.days}, ${SITE.hours.opens} to ${SITE.hours.closes} IST`;
    expect(corporateDesk.how.paragraphs.join(' ')).toContain(hours);
  });

  it('keeps the four matrix rows and the three pillars and three FAQ items', () => {
    expect(corporateDesk.matrix.rows.map((row) => row.department)).toEqual(['Procurement & Sales', 'Admin & Operations', 'Founders & Finance', 'HR & People Ops']);
    expect(corporateDesk.pillars.items).toHaveLength(3);
    expect(corporateDesk.faq.items).toHaveLength(3);
    expect(corporateDesk.hero.primary.href).toBe('#corporate-enquiry');
  });
});
