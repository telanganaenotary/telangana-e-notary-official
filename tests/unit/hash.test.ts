import { createHash, createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetServerEnvForTests } from '@/lib/env/server';
import { canonicalJson, hmacHex, hmacSha256Hex, sha256Hex, timingSafeEqualHex } from '@/lib/hash';

beforeEach(() => {
  resetServerEnvForTests();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.stubEnv('LOG_HASH_SECRET', 'unit-test-secret');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetServerEnvForTests();
});

describe('sha256Hex', () => {
  it('matches the known digest of "abc"', () => {
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
  it('accepts bytes', () => {
    expect(sha256Hex(new TextEncoder().encode('abc'))).toBe(sha256Hex('abc'));
  });
});

describe('hmacHex', () => {
  it('is HMAC-SHA-256 keyed with LOG_HASH_SECRET', () => {
    expect(hmacHex('value')).toBe(createHmac('sha256', 'unit-test-secret').update('value').digest('hex'));
  });
  it('is stable for the same input and differs by input', () => {
    expect(hmacHex('a')).toBe(hmacHex('a'));
    expect(hmacHex('a')).not.toBe(hmacHex('b'));
  });
  it('differs from an unkeyed hash and changes with the secret', () => {
    const first = hmacHex('a');
    expect(first).not.toBe(createHash('sha256').update('a').digest('hex'));
    resetServerEnvForTests();
    vi.stubEnv('LOG_HASH_SECRET', 'another-secret');
    expect(hmacHex('a')).not.toBe(first);
  });
});

describe('canonicalJson', () => {
  it('sorts keys at every depth', () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: [{ z: 1, y: 2 }] } })).toBe('{"a":{"c":[{"y":2,"z":1}],"d":2},"b":1}');
  });
  it('is independent of key insertion order', () => {
    expect(canonicalJson({ a: 1, b: 2 })).toBe(canonicalJson({ b: 2, a: 1 }));
  });
  it('omits undefined properties and keeps null', () => {
    expect(canonicalJson({ a: undefined, b: null })).toBe('{"b":null}');
  });
  it('keeps array order and turns undefined items into null', () => {
    expect(canonicalJson([3, 1, undefined])).toBe('[3,1,null]');
  });
  it('serialises dates through toJSON', () => {
    expect(canonicalJson({ d: new Date('2026-12-18T00:00:00.000Z') })).toBe('{"d":"2026-12-18T00:00:00.000Z"}');
  });
  it('throws on values JSON cannot represent and on cycles', () => {
    expect(() => canonicalJson({ a: Number.NaN })).toThrow(TypeError);
    expect(() => canonicalJson({ a: Infinity })).toThrow(TypeError);
    expect(() => canonicalJson({ a: 1n })).toThrow(TypeError);
    expect(() => canonicalJson({ a: () => 1 })).toThrow(TypeError);
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(() => canonicalJson(loop)).toThrow(/circular/);
  });
  it('allows the same object twice when it is not a cycle', () => {
    const shared = { x: 1 };
    expect(canonicalJson({ a: shared, b: shared })).toBe('{"a":{"x":1},"b":{"x":1}}');
  });
});

describe('timingSafeEqualHex', () => {
  const digest = sha256Hex('x');
  it('accepts equal hex, in any letter case', () => {
    expect(timingSafeEqualHex(digest, digest)).toBe(true);
    expect(timingSafeEqualHex(digest, digest.toUpperCase())).toBe(true);
  });
  it('rejects different values', () => {
    expect(timingSafeEqualHex(digest, sha256Hex('y'))).toBe(false);
  });
  it('rejects different lengths, odd lengths and non-hex input without throwing', () => {
    expect(timingSafeEqualHex('ab', 'abcd')).toBe(false);
    expect(timingSafeEqualHex('abc', 'abc')).toBe(false);
    expect(timingSafeEqualHex('zz', 'zz')).toBe(false);
    expect(timingSafeEqualHex('', '')).toBe(true);
  });
});

describe('hmacSha256Hex', () => {
  it('matches node:crypto for a caller-supplied key and does not use LOG_HASH_SECRET', () => {
    const bytes = new TextEncoder().encode('payload');
    expect(hmacSha256Hex('vendor-key', bytes)).toBe(createHmac('sha256', 'vendor-key').update('payload').digest('hex'));
    expect(hmacSha256Hex('vendor-key', bytes)).not.toBe(hmacHex('payload'));
  });
});
