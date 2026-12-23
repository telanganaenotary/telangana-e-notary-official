import { describe, expect, it } from 'vitest';
import { documents } from '@/content/en/documents';
import { forms } from '@/content/en/forms';
import { meeseva } from '@/content/en/meeseva';
import { servicesStatic } from '@/content/en/services-static';
import { SERVICES_FALLBACK } from '@/data/services-fallback';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';

// Owner decision 2026-12-23: the site never tells a visitor how many sub-services, titles, categories
// or departments sit inside the 9 core services ("24 services", "150+ deeds", "14 categories"), and
// search feedback shows no totals. "9 core services" itself is allowed and is not checked here.

const COUNT = /\d+\+?\s*(services|titles|categories|departments|deeds|agreements|affidavits|results|matches)\b/i;
const MORE_THAN = /more than \d/i;
const NUMBER_WORDS = /\b(twenty|thirty|fifty|hundred|hundreds|dozens)\b/i;

function offending(text: string): boolean {
  return COUNT.test(text) || MORE_THAN.test(text) || NUMBER_WORDS.test(text);
}

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) for (const entry of value) strings(entry, out);
  else if (value && typeof value === 'object') for (const entry of Object.values(value)) strings(entry, out);
  return out;
}

describe('no catalogue or sub-service counts in visitor-facing copy', () => {
  it.each(SERVICE_KEYS)('%s: sub-label, card text and SEO text carry no counts', (key) => {
    const service = SERVICES_FALLBACK[key];
    const texts = [servicesStatic.services[key].subLabel, service.shortDescription, service.seo.title ?? '', service.seo.description ?? ''];
    for (const text of texts) expect(text, text).not.toSatisfy(offending);
  });

  it('documents copy (hub, kinds, category) carries no counts', () => {
    for (const text of strings(documents)) expect(text, text).not.toSatisfy(offending);
  });

  it('MeeSeva copy carries no counts', () => {
    for (const text of strings(meeseva)) expect(text, text).not.toSatisfy(offending);
  });

  it('search and picker feedback has no count placeholder', () => {
    for (const text of [documents.hub.resultsFound, documents.hub.moreResults, forms.picker.resultsFound]) {
      expect(text).not.toMatch(/\{(count|shown)\}|\d/);
    }
  });
});
