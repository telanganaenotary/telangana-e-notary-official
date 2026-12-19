import { tryToParsePath } from 'next/dist/lib/try-to-parse-path';
import { describe, expect, it } from 'vitest';
import { unknownParamRedirects } from '@/lib/seo/unknown-param-redirects';
import { allPublicPaths } from '@/lib/seo/urls';

// Compiles each rule the way Next does (path-to-regexp, strict, case-insensitive), so the tests see
// the same regular expression the router runs. In production this is what answers an unknown param
// with a 308 before a function runs (docs/06 4.1).

interface Compiled {
  regex: RegExp;
  keys: string[];
  destination: string;
}

const rules: Compiled[] = unknownParamRedirects().map((rule) => {
  const parsed = tryToParsePath(rule.source);
  if (!parsed.regexStr || !parsed.tokens) throw new Error(`cannot compile ${rule.source}`);
  return {
    regex: new RegExp(parsed.regexStr, 'i'),
    keys: parsed.tokens.flatMap((t) => (typeof t === 'object' ? [String(t.name)] : [])),
    destination: rule.destination,
  };
});

/** Where the first matching rule sends `path`, or undefined when no rule matches. */
function redirectTarget(path: string): string | undefined {
  for (const rule of rules) {
    const match = rule.regex.exec(path);
    if (!match) continue;
    return rule.destination.replace(/:(\w+)/g, (_whole, key: string) => match[rule.keys.indexOf(key) + 1] ?? '');
  }
  return undefined;
}

describe('unknownParamRedirects', () => {
  it('never redirects a valid public URL (all 64)', () => {
    for (const path of allPublicPaths()) expect(redirectTarget(path), path).toBeUndefined();
  });

  it('never redirects a valid URL with a trailing slash either (Next strips it first)', () => {
    for (const path of allPublicPaths().filter((p) => p !== '/')) expect(redirectTarget(`${path}/`), path).toBeUndefined();
  });

  it('sends an unknown service slug to /services and a deeper path under a known one to that service', () => {
    expect(redirectTarget('/services/nope')).toBe('/services');
    expect(redirectTarget('/services/nope/more')).toBe('/services');
    expect(redirectTarget('/services/affidavit/extra')).toBe('/services/affidavit');
  });

  it('sends an unknown document kind to /documents, including deeper paths', () => {
    expect(redirectTarget('/documents/nope')).toBe('/documents');
    expect(redirectTarget('/documents/nope/identity-name-civil-status')).toBe('/documents');
  });

  it('sends an unknown category to its own kind, and a known category of another kind there too', () => {
    expect(redirectTarget('/documents/affidavits/nope')).toBe('/documents/affidavits');
    expect(redirectTarget('/documents/nri/nope')).toBe('/documents/nri');
    expect(redirectTarget('/documents/deeds/identity-name-civil-status')).toBe('/documents/deeds');
    expect(redirectTarget('/documents/affidavits/identity-name-civil-status/extra')).toBe('/documents/affidavits/identity-name-civil-status');
  });

  it('sends an unknown MeeSeva department to the index', () => {
    expect(redirectTarget('/meeseva-checklist/nope')).toBe('/meeseva-checklist');
    expect(redirectTarget('/meeseva-checklist/revenue/extra')).toBe('/meeseva-checklist/revenue');
  });
});
