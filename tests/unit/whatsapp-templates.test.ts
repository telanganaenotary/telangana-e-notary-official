import { describe, expect, it } from 'vitest';
import {
  WA_FALLBACK_DETAILS,
  WA_FALLBACK_SERVICE,
  WA_TEMPLATES,
  adminAlertParams,
  buildTemplatePayload,
  formatIndianWhatsAppPhone,
  normalizeIndianWhatsAppPhone,
  sanitizeTemplateParam,
  visitorConfirmationParams,
} from '@/lib/domain/whatsapp/templates';

/** Small deterministic PRNG (mulberry32), so a failing case can be reproduced. */
function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const POOL = ['a', 'Z', '7', ' ', '     ', '\n', '\r\n', '\r', '\t', '{{', '}}', '{', '\u00A0', '\u2028', '\u200B', '\u202E', '\u0000', '\u0C24\u0C46', '\uD83D\uDE00', '.'];

describe('sanitizeTemplateParam (Meta error 132018)', () => {
  it('removes newlines, carriage returns and tabs without gluing words', () => {
    expect(sanitizeTemplateParam('Line one\nLine two')).toBe('Line one Line two');
    expect(sanitizeTemplateParam('a\r\nb\rc')).toBe('a b c');
    expect(sanitizeTemplateParam('a\tb\t\tc')).toBe('a b c');
  });

  it('collapses runs of whitespace (including more than 4 spaces) to one space and trims', () => {
    expect(sanitizeTemplateParam('   a      b  \u00A0  c   ')).toBe('a b c');
  });

  it('returns the fallback for empty or whitespace-only input', () => {
    expect(sanitizeTemplateParam('')).toBe('Not provided');
    expect(sanitizeTemplateParam(' \n\t\r  ')).toBe('Not provided');
    expect(sanitizeTemplateParam('{{}}')).toBe('Not provided');
    expect(sanitizeTemplateParam(undefined)).toBe('Not provided');
    expect(sanitizeTemplateParam(null, { fallback: 'X' })).toBe('X');
  });

  it('truncates past 200 characters with an ellipsis, and leaves an exact fit alone', () => {
    const out = sanitizeTemplateParam('word '.repeat(100), { max: 200 });
    expect([...out]).toHaveLength(200);
    expect(out.endsWith('\u2026')).toBe(true);
    expect(sanitizeTemplateParam('x'.repeat(200), { max: 200 })).toBe('x'.repeat(200));
    expect([...sanitizeTemplateParam('y'.repeat(81))]).toHaveLength(80); // default max (names, services)
  });

  it('strips brace pairs and invisible or bidi characters', () => {
    expect(sanitizeTemplateParam('x {{1}} y')).toBe('x 1 y');
    expect(sanitizeTemplateParam('{{{{a}}}}')).toBe('a');
    expect(sanitizeTemplateParam('a\u202Eb\u200Bc')).toBe('abc');
  });

  it('never splits a surrogate pair', () => {
    const out = sanitizeTemplateParam('\uD83D\uDE00'.repeat(50), { max: 10 });
    expect([...out].length).toBeLessThanOrEqual(10);
    expect(out).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/);
  });

  it('property: never empty, no control chars, no double spaces, no braces, within max, idempotent', () => {
    const next = rng(20261231);
    for (let i = 0; i < 1000; i++) {
      let input = '';
      for (let p = Math.floor(next() * 80); p > 0; p--) input += POOL[Math.floor(next() * POOL.length)];
      const max = 1 + Math.floor(next() * 220);
      const out = sanitizeTemplateParam(input, { max });
      expect(out.length).toBeGreaterThan(0);
      expect(out).not.toMatch(/[\u0000-\u001F\u007F-\u009F]/);
      expect(out).not.toMatch(/\s{2,}/);
      expect(out).not.toMatch(/\{\{|\}\}/);
      expect([...out].length).toBeLessThanOrEqual(Math.max(max, 'Not provided'.length));
      expect(out).toBe(out.trim());
      expect(sanitizeTemplateParam(out, { max: Math.max(max, 12) })).toBe(out);
    }
  });
});

describe('normalizeIndianWhatsAppPhone', () => {
  it.each([
    ['9876543210', '919876543210'],
    ['09876543210', '919876543210'],
    ['919876543210', '919876543210'],
    ['+919876543210', '919876543210'],
    ['+91 98765 43210', '919876543210'],
    ['+91-98765-43210', '919876543210'],
    ['98765-43210', '919876543210'],
    ['(+91) 98765 43210', '919876543210'],
    ['0091 98765 43210', '919876543210'],
    ['  6000000000  ', '916000000000'],
  ])('%s becomes %s', (input, expected) => {
    expect(normalizeIndianWhatsAppPhone(input)).toBe(expected);
  });

  it.each([
    ['040 2345 6789'], // Hyderabad landline
    ['+91 40 2345 6789'], // landline in international form
    ['5876543210'], // does not start with 6 to 9
    ['987654321'], // 9 digits
    ['98765432101'], // 11 digits without a trunk 0
    ['+65 8123 4567'], // Singapore: 10 digits starting with 6, but not India
    ['+971 50 123 4567'], // UAE
    ['+1 619 555 1234'], // US
    [''],
    ['   '],
    ['not a number'],
  ])('rejects %s', (input) => {
    expect(normalizeIndianWhatsAppPhone(input)).toBeNull();
  });

  it('rejects non-string input without throwing', () => {
    expect(normalizeIndianWhatsAppPhone(undefined)).toBeNull();
    expect(normalizeIndianWhatsAppPhone(9876543210)).toBeNull();
  });

  it('formats a valid number for the admin alert', () => {
    expect(formatIndianWhatsAppPhone('+919876543210')).toBe('+91 9876543210');
    expect(formatIndianWhatsAppPhone('+971501234567')).toBeNull();
  });
});

describe('template parameters', () => {
  it('admin_new_enquiry_alert: exactly 4 params in order, with fallbacks', () => {
    expect(adminAlertParams({ name: 'Asha  Rao', phone: '+91 9876543210', service: 'Affidavit', details: 'Location: Adilabad\nPreferred contact: Phone call' })).toEqual([
      'Asha Rao',
      '+91 9876543210',
      'Affidavit',
      'Location: Adilabad Preferred contact: Phone call',
    ]);
    const empty = adminAlertParams({ name: '', phone: '', service: undefined, details: '  ' });
    expect(empty).toEqual(['Not provided', 'Not provided', WA_FALLBACK_SERVICE, WA_FALLBACK_DETAILS]);
    expect([...(adminAlertParams({ name: 'n', phone: 'p', service: 's', details: 'd'.repeat(500) })[3])]).toHaveLength(200);
  });

  it('visitor_enquiry_confirmation: exactly 3 params in order', () => {
    expect(visitorConfirmationParams({ name: 'Asha Rao', service: 'Notarise Now', ref: 'TEN-261231-7KQ2M' })).toEqual([
      'Asha Rao',
      'Notarise Now',
      'TEN-261231-7KQ2M',
    ]);
    expect(visitorConfirmationParams({ name: 'A', service: undefined, ref: 'TEN-261231-7KQ2M' })[1]).toBe('General Notary Enquiry');
  });

  it('keeps the longest rendered parameters well under 1,024 characters', () => {
    const long = 'x'.repeat(5000);
    const total = adminAlertParams({ name: long, phone: long, service: long, details: long }).join('').length;
    expect(total).toBeLessThanOrEqual(400);
  });
});

describe('buildTemplatePayload (docs/04 A8.3)', () => {
  it('admin_new_enquiry_alert: body component with 4 positional params, language en', () => {
    const params = adminAlertParams({ name: 'Ravi Kumar', phone: '+91 9876543210', service: 'Affidavit', details: 'Location: Mancherial' });
    expect(buildTemplatePayload({ to: '919000000001', template: WA_TEMPLATES.adminAlert, languageCode: 'en', params })).toEqual({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: '919000000001',
      type: 'template',
      template: {
        name: 'admin_new_enquiry_alert',
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: 'Ravi Kumar' },
              { type: 'text', text: '+91 9876543210' },
              { type: 'text', text: 'Affidavit' },
              { type: 'text', text: 'Location: Mancherial' },
            ],
          },
        ],
      },
    });
  });

  it('visitor_enquiry_confirmation: 3 params, language en, and no button component', () => {
    const params = visitorConfirmationParams({ name: 'Ravi Kumar', service: 'Affidavit', ref: 'TEN-261231-7KQ2M' });
    const payload = buildTemplatePayload({ to: '919876543210', template: WA_TEMPLATES.visitorConfirmation, languageCode: 'en', params });
    expect(payload).toEqual({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: '919876543210',
      type: 'template',
      template: {
        name: 'visitor_enquiry_confirmation',
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: 'Ravi Kumar' },
              { type: 'text', text: 'Affidavit' },
              { type: 'text', text: 'TEN-261231-7KQ2M' },
            ],
          },
        ],
      },
    });
    expect(payload.template.components.map((c) => c.type)).toEqual(['body']);
    expect(JSON.stringify(payload)).not.toContain('button');
  });

  it('re-sanitises raw params, so nothing Meta rejects reaches the payload', () => {
    const payload = buildTemplatePayload({ to: '919876543210', template: WA_TEMPLATES.visitorConfirmation, languageCode: 'en', params: ['a\nb', '', 'c     d'] });
    expect(payload.template.components[0].parameters.map((p) => p.text)).toEqual(['a b', 'Not provided', 'c d']);
  });
});
