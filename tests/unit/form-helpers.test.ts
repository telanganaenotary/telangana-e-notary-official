import { describe, expect, it } from 'vitest';
import { errors } from '@/content/en/errors';
import { dropEmpty, errorText, fieldId, fillTemplate, mailtoHref, utmFromSearch } from '@/lib/forms/helpers';
import { parsePending } from '@/lib/forms/pending-summary';

describe('fieldId', () => {
  it('turns a path into a DOM id', () => {
    expect(fieldId('contact.phone.national')).toBe('contact-phone-national');
    expect(fieldId('details.applicant.address.pin')).toBe('details-applicant-address-pin');
  });
});

describe('fillTemplate', () => {
  it('replaces known placeholders and leaves unknown ones', () => {
    expect(fillTemplate('{a} of {b} and {c}', { a: 2, b: 'five' })).toBe('2 of five and {c}');
  });
  it('does not read inherited properties', () => {
    expect(fillTemplate('{constructor}', {})).toBe('{constructor}');
  });
});

describe('errorText', () => {
  it('looks a key up and falls back to the invalid text', () => {
    expect(errorText(errors, 'errors.phone.invalid')).toBe(errors['errors.phone.invalid']);
    expect(errorText(errors, 'not a key')).toBe(errors['errors.field.invalid']);
    expect(errorText(errors, undefined)).toBe(errors['errors.field.invalid']);
  });
});

describe('dropEmpty', () => {
  it('removes blanks at any depth and keeps false and 0', () => {
    expect(
      dropEmpty({ a: '', b: '  ', c: 'x', d: { e: '', f: false, g: 0, h: Number.NaN }, i: [1, '', null], j: null }),
    ).toEqual({ c: 'x', d: { f: false, g: 0 }, i: [1] });
  });
  it('leaves a whole-form shape intact', () => {
    expect(dropEmpty({ contact: { fullName: 'Asha', email: '' } })).toEqual({ contact: { fullName: 'Asha' } });
  });
});

describe('utmFromSearch', () => {
  it('reads and cleans the three parameters', () => {
    expect(utmFromSearch('?utm_source=google&utm_medium=cpc&utm_campaign=spring_2026')).toEqual({
      source: 'google',
      medium: 'cpc',
      campaign: 'spring_2026',
    });
  });
  it('strips odd characters, cuts to the limit and omits empties', () => {
    const out = utmFromSearch(`?utm_source=${'a'.repeat(100)}&utm_medium=%3Cb%3E&utm_campaign=`);
    expect(out).toEqual({ source: 'a'.repeat(40), medium: 'b' });
  });
  it('is undefined when nothing is set', () => {
    expect(utmFromSearch('?q=rent')).toBeUndefined();
    expect(utmFromSearch('')).toBeUndefined();
  });
});

describe('mailtoHref', () => {
  it('builds an encoded mailto link', () => {
    const href = mailtoHref('support@example.com', 'My request TEN-261218-634TW', 'Name: Asha\nService: Affidavit');
    expect(href.startsWith('mailto:support@example.com?subject=My%20request%20TEN-261218-634TW&body=')).toBe(true);
    expect(href).toContain('Name%3A%20Asha%0AService');
  });
  it('keeps a long summary within the mailto limit', () => {
    const href = mailtoHref('support@example.com', 'S', 'x'.repeat(5000));
    expect(href.length).toBeLessThan(2100);
  });
});

describe('parsePending', () => {
  it('accepts a well-formed value', () => {
    expect(parsePending(JSON.stringify({ service: 'affidavit', ref: 'TEN-261218-634TW', summary: 'a' }))).toEqual({
      service: 'affidavit',
      ref: 'TEN-261218-634TW',
      summary: 'a',
    });
    expect(parsePending(JSON.stringify({ service: 'affidavit', summary: 'a' }))).toEqual({ service: 'affidavit', summary: 'a' });
  });
  it('treats anything else as absent', () => {
    expect(parsePending(null)).toBeNull();
    expect(parsePending('not json')).toBeNull();
    expect(parsePending('42')).toBeNull();
    expect(parsePending(JSON.stringify({ service: 1, summary: 'a' }))).toBeNull();
    expect(parsePending(JSON.stringify({ service: 'x', summary: 'a'.repeat(3001) }))).toBeNull();
  });
});
