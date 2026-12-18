import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// phone.ts, the enquiry schema and the geo data are imported by the client forms (Phase 8), so
// they must stay free of server-only code and of the heavy `max` phone metadata.

const ROOT = process.cwd();

function filesIn(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.ts'))
    .map((e) => join(dir, e.name));
}

const CLIENT_SHARED = [
  'src/lib/phone.ts',
  'src/lib/result.ts',
  'src/lib/assert-never.ts',
  'src/lib/timeouts.ts',
  ...filesIn('src/lib/domain/enquiry'),
  ...filesIn('src/data/geo'),
];

/** Import and require specifiers, including `import 'x'` and `import type`. */
function specifiers(source: string): string[] {
  const found: string[] = [];
  for (const m of source.matchAll(/(?:from|import|require\()\s*['"]([^'"]+)['"]/g)) found.push(m[1] as string);
  return found;
}

describe('client-shared modules', () => {
  it('lists the files this guard covers', () => {
    expect(CLIENT_SHARED).toEqual(
      expect.arrayContaining([
        'src/lib/phone.ts',
        join('src/lib/domain/enquiry', 'schema.ts'),
        join('src/lib/domain/enquiry', 'sanitize.ts'),
        join('src/data/geo', 'countries.ts'),
      ]),
    );
  });

  it.each(CLIENT_SHARED)('%s imports nothing server-only', (file) => {
    const imports = specifiers(readFileSync(join(ROOT, file), 'utf8'));
    for (const spec of imports) {
      expect(spec, `${relative(ROOT, join(ROOT, file))} imports ${spec}`).not.toMatch(/^node:/);
      expect(spec).not.toBe('server-only');
      expect(spec).not.toMatch(/^libphonenumber-js\/(?:max|mobile)$/);
      expect(spec).not.toBe('libphonenumber-js'); // the default entry is the full "max" metadata
      expect(spec).not.toMatch(/^@\/lib\/(?:hash|env\/|adapters|container)/);
      expect(spec).not.toMatch(/^@upstash\//);
      expect(spec).not.toBe('resend');
    }
  });

  it('phone.ts and countries.ts use libphonenumber-js/min', () => {
    for (const file of ['src/lib/phone.ts', 'src/data/geo/countries.ts']) {
      expect(specifiers(readFileSync(join(ROOT, file), 'utf8'))).toContain('libphonenumber-js/min');
    }
  });

  it('hash.ts is the server-only counterpart: server-only first, node:crypto', () => {
    const source = readFileSync(join(ROOT, 'src/lib/hash.ts'), 'utf8');
    expect(source.trimStart().startsWith('import "server-only"')).toBe(true);
    expect(specifiers(source)).toContain('node:crypto');
  });
});
