import { describe, expect, it } from 'vitest';
import { assertNever } from '@/lib/assert-never';
import { err, ok, type Result } from '@/lib/result';

type Shape = { kind: 'a' } | { kind: 'b' };

function describeShape(shape: Shape): string {
  switch (shape.kind) {
    case 'a':
      return 'A';
    case 'b':
      return 'B';
    default:
      return assertNever(shape);
  }
}

describe('Result', () => {
  it('wraps a value and an error', () => {
    expect(ok(5)).toEqual({ ok: true, value: 5 });
    expect(err('nope')).toEqual({ ok: false, error: 'nope' });
  });

  it('narrows on the ok flag', () => {
    const r: Result<number, string> = Math.random() > 2 ? ok(1) : err('x');
    if (r.ok) expect(r.value).toBe(1);
    else expect(r.error).toBe('x');
  });
});

describe('assertNever', () => {
  it('lets an exhaustive switch compile and run', () => {
    expect(describeShape({ kind: 'a' })).toBe('A');
    expect(describeShape({ kind: 'b' })).toBe('B');
  });

  it('throws for a value that escaped the type system, without echoing it', () => {
    const escaped = { kind: 'c', secret: 'do-not-log-me' } as unknown as Shape;
    expect(() => describeShape(escaped)).toThrow(/Unhandled case/);
    expect(() => describeShape(escaped)).not.toThrow(/do-not-log-me/);
  });
});
