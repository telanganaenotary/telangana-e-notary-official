import { describe, expect, it } from 'vitest';
import {
  EMAIL_SUBJECT_MAX,
  findGovernmentId,
  sanitizeText,
  toEmailSubject,
  toWaParam,
} from '@/lib/domain/enquiry/sanitize';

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

const POOL = [
  'a', 'B', 'z', '7', ' ', ' ', ' ', '  ', '     ', '       ', '\n', '\r\n', '\r', '\t', '\t\t', '{{', '}}', '{', '}', '{{{{',
  '\u00A0', '\u2028', '\u200B', '\u200C', '\u200D', '\u2060', '\uFEFF', '\u202E', '\u2066', '\u0000', '\u0007', '\u0085',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41', '\u0939\u093F\u0928\u094D\u0926\u0940', 'caf\u00E9', 'e\u0301', '\uD83D\uDE00', '.', ',', '-',
];

function randomString(next: () => number, maxParts = 60): string {
  const parts = Math.floor(next() * maxParts);
  let s = '';
  for (let i = 0; i < parts; i++) s += POOL[Math.floor(next() * POOL.length)];
  return s;
}

describe('sanitizeText (docs/04 A6 steps 1 to 4)', () => {
  it('normalises to NFC', () => {
    expect(sanitizeText('e\u0301')).toBe('\u00E9');
  });

  it('removes C0, DEL and C1 controls', () => {
    expect(sanitizeText('a\u0000b\u0007c\u007Fd\u0085e')).toBe('abcde');
  });

  it('turns tabs and other whitespace into single spaces so words stay apart', () => {
    expect(sanitizeText('a\tb\u00A0c\u2028d')).toBe('a b c d');
  });

  it('removes bidi overrides, isolates and zero-width characters', () => {
    expect(sanitizeText('a\u202Eb\u2066c\u2069d\u200Be\u2060f\uFEFFg')).toBe('abcdefg');
  });

  it('keeps ZWJ and ZWNJ for Indic conjuncts', () => {
    const telugu = '\u0C15\u0C4D\u200C\u0C37';
    const devanagari = '\u0915\u094D\u200D\u0937';
    expect(sanitizeText(telugu)).toBe(telugu);
    expect(sanitizeText(devanagari)).toBe(devanagari);
  });

  it('collapses runs of spaces and trims', () => {
    expect(sanitizeText('   a     b   c   ')).toBe('a b c');
  });

  it('single-line mode turns newlines into spaces', () => {
    expect(sanitizeText('line one\nline two\r\nline three')).toBe('line one line two line three');
  });

  it('multiline mode keeps newlines, normalises CRLF, caps blank lines at one and trims line edges', () => {
    expect(sanitizeText('a\r\nb\n\n\n\nc \n  d', { multiline: true })).toBe('a\nb\n\nc\nd');
  });

  it('multiline mode still strips other controls', () => {
    expect(sanitizeText('a\u0000\nb', { multiline: true })).toBe('a\nb');
  });

  it('returns an empty string for empty or whitespace-only input', () => {
    expect(sanitizeText('')).toBe('');
    expect(sanitizeText(' \t \n \u200B ')).toBe('');
  });

  it('property: output is NFC, has no controls or bidi, no space runs, and is idempotent', () => {
    const next = rng(20261218);
    for (let i = 0; i < 500; i++) {
      const input = randomString(next);
      for (const multiline of [false, true]) {
        const out = sanitizeText(input, { multiline });
        expect(out).toBe(out.normalize('NFC'));
        expect(out).not.toMatch(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/);
        expect(out).not.toMatch(/[\u202A-\u202E\u2066-\u2069\u200B\u2060\uFEFF]/);
        expect(out).not.toMatch(/ {2,}/);
        expect(out).not.toMatch(/\n{3,}/);
        expect(out).toBe(out.trim());
        expect(sanitizeText(out, { multiline })).toBe(out);
        if (!multiline) expect(out).not.toContain('\n');
      }
    }
  });
});

describe('toWaParam (error 132018)', () => {
  it('turns line breaks and tabs into a middle dot separator', () => {
    expect(toWaParam('a\nb')).toBe('a \u00B7 b');
    expect(toWaParam('a\r\nb')).toBe('a \u00B7 b');
    expect(toWaParam('a\tb')).toBe('a \u00B7 b');
  });

  it('collapses runs of whitespace to one space', () => {
    expect(toWaParam('a          b')).toBe('a b');
  });

  it('strips braces pairs, including ones that re-form after stripping', () => {
    expect(toWaParam('x {{name}} y')).toBe('x name y');
    expect(toWaParam('{{{{a}}}}')).toBe('a');
    expect(toWaParam('{{{a}}}')).not.toMatch(/\{\{|\}\}/);
  });

  it('truncates to max with an ellipsis (default 120, name 60)', () => {
    const long = 'word '.repeat(100);
    const out = toWaParam(long);
    expect([...out].length).toBeLessThanOrEqual(120);
    expect(out.endsWith('\u2026')).toBe(true);
    expect([...toWaParam(long, 60)].length).toBeLessThanOrEqual(60);
  });

  it('does not truncate text that fits exactly', () => {
    const exact = 'x'.repeat(60);
    expect(toWaParam(exact, 60)).toBe(exact);
  });

  it('never splits a surrogate pair when truncating', () => {
    const out = toWaParam('\uD83D\uDE00'.repeat(50), 10);
    expect([...out].length).toBeLessThanOrEqual(10);
    expect(out).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/);
  });

  it('replaces an empty value with an em dash', () => {
    expect(toWaParam('')).toBe('\u2014');
    expect(toWaParam('   \n\t  ')).toBe('\u2014');
    expect(toWaParam('{{}}')).toBe('\u2014');
  });

  it('property: no newline, tab, 5+ spaces or brace pairs, never empty, within max', () => {
    const next = rng(42);
    for (let i = 0; i < 1000; i++) {
      const input = randomString(next, 120);
      const max = 1 + Math.floor(next() * 150);
      const out = toWaParam(input, max);
      expect(out).not.toMatch(/[\n\r\t]/);
      expect(out).not.toMatch(/ {5,}/);
      expect(out).not.toMatch(/\s{2,}/);
      expect(out).not.toMatch(/\{\{|\}\}/);
      expect(out.length).toBeGreaterThan(0);
      expect([...out].length).toBeLessThanOrEqual(max);
      expect(out).toBe(out.trim());
    }
  });
});

describe('toEmailSubject', () => {
  it('strips CR and LF so a header cannot be injected', () => {
    const out = toEmailSubject('Hello\r\nBcc: attacker@example.com');
    expect(out).not.toMatch(/[\r\n]/);
    expect(out).toBe('Hello Bcc: attacker@example.com');
  });

  it('is at most 120 characters', () => {
    expect([...toEmailSubject('x'.repeat(500))].length).toBeLessThanOrEqual(EMAIL_SUBJECT_MAX);
    expect([...toEmailSubject('x'.repeat(500), 9999)].length).toBeLessThanOrEqual(EMAIL_SUBJECT_MAX);
  });

  it('falls back to an em dash when empty', () => {
    expect(toEmailSubject(' \r\n ')).toBe('\u2014');
  });

  it('property: always a single line within the limit', () => {
    const next = rng(7);
    for (let i = 0; i < 500; i++) {
      const out = toEmailSubject(randomString(next, 200));
      expect(out).not.toMatch(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]/);
      expect([...out].length).toBeLessThanOrEqual(EMAIL_SUBJECT_MAX);
    }
  });
});

describe('findGovernmentId (docs/05 A6.1)', () => {
  it.each([
    '234567890123',
    '2345 6789 0123',
    '2345-6789-0123',
    'my number is 2345 6789 0123 please',
    'ID:234567890123.',
  ])('flags a 12-digit ID in %j', (text) => {
    expect(findGovernmentId(text)).toBe('twelve_digit_id');
  });

  it.each(['ABCPE1234F', 'abcpe1234f', 'PAN is ABCPE1234F.', 'ABCPE1234F is mine'])('flags a PAN-like value in %j', (text) => {
    expect(findGovernmentId(text)).toBe('tax_id');
  });

  it.each([
    '',
    'Please call me tomorrow',
    '9876543210', // a 10-digit phone number
    '+919876543210', // an international phone number
    '+91 98765 43210',
    '1234 5678 9012', // starts with 1: not in the 2-9 range
    '23456789012', // 11 digits
    '2345678901234', // 13 digits
    'Survey No. 123/4, plot 56',
    'ABCDE1234F', // 4th letter D is not a holder type
    'ABCPE12345', // wrong last character
    'XABCPE1234F', // extra letter in front
    'Case 2024-0001',
  ])('does not flag %j', (text) => {
    expect(findGovernmentId(text)).toBeNull();
  });
});
