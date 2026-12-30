import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MEESEVA_DEPARTMENT_IDS } from '@/data/meeseva/departments';
import { EVENT_SPECS, isAnalyticsEventName, sanitizeEventParams } from '@/lib/analytics/events';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';
import { serializeJsonLd } from '@/components/seo/json-ld';

describe('analytics event catalogue', () => {
  it('lists exactly the documented events', () => {
    expect(Object.keys(EVENT_SPECS).sort()).toEqual(
      [
        'bci_acknowledged',
        'button_click',
        'catalogue_search',
        'email_click',
        'enquiry_failed',
        'enquiry_started',
        'enquiry_submit_attempted',
        'enquiry_submitted',
        'link_click',
        'meeseva_checklist_completed',
        'phone_click',
        'social_click',
        'web_vitals',
      ].sort(),
    );
  });

  it('keeps the department list in step with the MeeSeva data', () => {
    expect([...EVENT_SPECS.meeseva_checklist_completed.department]).toEqual([...MEESEVA_DEPARTMENT_IDS]);
  });

  it('uses the 8 service keys', () => {
    expect([...EVENT_SPECS.enquiry_started.service]).toEqual([...SERVICE_KEYS]);
  });

  it('never allows a free-text parameter', () => {
    for (const spec of Object.values(EVENT_SPECS)) {
      for (const rule of Object.values(spec)) {
        expect(rule === 'number' || rule === 'path' || rule === 'slug' || Array.isArray(rule)).toBe(true);
      }
    }
  });

  it('recognises event names', () => {
    expect(isAnalyticsEventName('web_vitals')).toBe(true);
    expect(isAnalyticsEventName('toString')).toBe(false);
    expect(isAnalyticsEventName(42)).toBe(false);
  });
});

describe('sanitizeEventParams', () => {
  it('keeps allowlisted, valid params', () => {
    expect(sanitizeEventParams('enquiry_failed', { service: 'affidavit', state: 'throttled' })).toEqual({
      service: 'affidavit',
      state: 'throttled',
    });
  });

  it('drops params that are not on the allowlist (PII)', () => {
    const out = sanitizeEventParams('enquiry_started', {
      service: 'e-bond-paper',
      fullName: 'A Person',
      phone: '+919812345678',
      email: 'a@example.com',
      ref: 'TEN-261218-RZP9S',
    });
    expect(out).toEqual({ service: 'e-bond-paper' });
  });

  it('drops values outside the enum, such as a search term', () => {
    expect(sanitizeEventParams('catalogue_search', { kind: 'rent agreement for Rahul' })).toEqual({});
    expect(sanitizeEventParams('catalogue_search', { kind: 'deed', q: 'rent' })).toEqual({ kind: 'deed' });
  });

  it('accepts only finite numbers for numeric params and rounds them', () => {
    const base = { metric: 'LCP', rating: 'good' };
    expect(sanitizeEventParams('web_vitals', { ...base, value: 1234.56789 })).toEqual({ ...base, value: 1234.568 });
    expect(sanitizeEventParams('web_vitals', { ...base, value: Number.NaN })).toEqual(base);
    expect(sanitizeEventParams('web_vitals', { ...base, value: '12' })).toEqual(base);
  });

  it('ignores inherited keys and non-object input', () => {
    expect(sanitizeEventParams('bci_acknowledged', null)).toEqual({});
    expect(sanitizeEventParams('bci_acknowledged', 'affidavit')).toEqual({});
    expect(sanitizeEventParams('bci_acknowledged', Object.create({ service: 'affidavit' }))).toEqual({});
  });

  it('accepts only internal route paths for link_path', () => {
    expect(sanitizeEventParams('link_click', { area: 'header', link_path: '/services/e-bond-paper' })).toEqual({
      area: 'header',
      link_path: '/services/e-bond-paper',
    });
    expect(sanitizeEventParams('link_click', { area: 'main', link_path: '/' })).toEqual({ area: 'main', link_path: '/' });
    for (const bad of ['/contact?name=Rahul', '/a#b', 'https://x.example/', '/9812345678', '/A Person', `/${'a'.repeat(130)}`]) {
      expect(sanitizeEventParams('link_click', { area: 'main', link_path: bad })).toEqual({ area: 'main' });
    }
  });

  it('accepts only letter slugs for button_label', () => {
    expect(sanitizeEventParams('button_click', { area: 'form', button_label: 'send-enquiry' })).toEqual({
      area: 'form',
      button_label: 'send-enquiry',
    });
    for (const bad of ['Send enquiry', 'call-9812345678', 'a@b', '', 'a'.repeat(41)]) {
      expect(sanitizeEventParams('button_click', { area: 'form', button_label: bad })).toEqual({ area: 'form' });
    }
  });
});

describe('track', () => {
  const sendGAEvent = vi.fn();
  const sendGTMEvent = vi.fn();
  // track() loads @next/third-parties on first use, so let its dynamic import settle before asserting a no-op.
  const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 20));

  async function load(gaId: string | undefined, gtmId?: string) {
    vi.resetModules();
    vi.doMock('@next/third-parties/google', () => ({ sendGAEvent, sendGTMEvent }));
    vi.doMock('@/lib/env/public', () => ({ gaMeasurementId: gaId, gtmId }));
    return (await import('@/lib/analytics/track')).track;
  }

  beforeEach(() => {
    sendGAEvent.mockReset();
    sendGTMEvent.mockReset();
  });
  afterEach(() => {
    vi.doUnmock('@next/third-parties/google');
    vi.doUnmock('@/lib/env/public');
  });

  it('is a no-op when no measurement ID is set', async () => {
    const track = await load(undefined);
    track('enquiry_started', { service: 'affidavit' });
    await flush();
    expect(sendGAEvent).not.toHaveBeenCalled();
    expect(sendGTMEvent).not.toHaveBeenCalled();
  });

  it('pushes a dataLayer event, and not a gtag event, when GTM is configured', async () => {
    const track = await load('G-TEST123456', 'GTM-TEST123');
    const loose = { area: 'footer', phone: '+919812345678' } as unknown as { area: 'footer' };
    track('phone_click', loose);
    await vi.waitFor(() => expect(sendGTMEvent).toHaveBeenCalledTimes(1));
    expect(sendGTMEvent).toHaveBeenCalledWith({ event: 'phone_click', area: 'footer' });
    expect(sendGAEvent).not.toHaveBeenCalled();
  });

  it('sends only allowlisted params when GA4 is configured', async () => {
    const track = await load('G-TEST123456');
    const loose = { service: 'affidavit', phone: '+919812345678', note: 'free text' } as unknown as { service: 'affidavit' };
    track('enquiry_submitted', loose);
    await vi.waitFor(() => expect(sendGAEvent).toHaveBeenCalledTimes(1));
    expect(sendGAEvent).toHaveBeenCalledWith('event', 'enquiry_submitted', { service: 'affidavit' });
  });

  it('refuses an event name that is not on the catalogue', async () => {
    const track = await load('G-TEST123456');
    (track as (n: string, p: object) => void)('page_view_custom', { service: 'affidavit' });
    await flush();
    expect(sendGAEvent).not.toHaveBeenCalled();
  });
});

describe('GA4 consent default', () => {
  it('grants analytics storage and denies every ad signal', async () => {
    const { CONSENT_DEFAULT } = await import('@/components/analytics/ga-consent-default');
    const match = CONSENT_DEFAULT.match(/gtag\('consent','default',(\{[^}]*\})\)/);
    expect(match).not.toBeNull();
    const state = match?.[1] ?? '';
    expect(state).toContain("analytics_storage:'granted'");
    expect(state).toContain("ad_storage:'denied'");
    expect(state).toContain("ad_user_data:'denied'");
    expect(state).toContain("ad_personalization:'denied'");
    expect(state).not.toMatch(/ad_(?:storage|user_data|personalization):'granted'/);
    expect(CONSENT_DEFAULT).toContain('allow_google_signals:false');
    expect(CONSENT_DEFAULT).toContain('allow_ad_personalization_signals:false');
  });
});

describe('serializeJsonLd', () => {
  it('escapes "<" so a value cannot close the script tag', () => {
    const out = serializeJsonLd({ name: '</script><script>alert(1)</script>' });
    expect(out).not.toContain('<');
    expect(out).toContain('\\u003c/script>');
    expect(JSON.parse(out)).toEqual({ name: '</script><script>alert(1)</script>' });
  });
});
