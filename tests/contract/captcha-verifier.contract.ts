import { describe, expect, it } from 'vitest';
import type { CaptchaVerifier } from '@/lib/ports/captcha-verifier';

type MakeVerifier = () => CaptchaVerifier | Promise<CaptchaVerifier>;

const VALID = ['verified', 'invalid', 'unverified_outage', 'test'] as const;
const CTX = { action: 'enquiry', remoteIpHash: 'h'.repeat(64) };

/**
 * Port contract for CaptchaVerifier (docs/03 A4, docs/04 A4.2). Run it against every adapter.
 * The suite does not assert which of the four states a given token gets, because that depends on the
 * adapter's key (test keys give 'test'). It asserts the closed set of states and that nothing throws.
 */
export function describeCaptchaVerifier(name: string, makeVerifier: MakeVerifier): void {
  describe(`CaptchaVerifier contract: ${name}`, () => {
    it('verify returns one of the four valid states', async () => {
      const verifier = await makeVerifier();
      expect(VALID).toContain(await verifier.verify('some-token', CTX));
    });

    it.each([
      ['an empty token', ''],
      ['a very long token', 'x'.repeat(5000)],
      ['a token with unusual characters', '\u0000\n"\'<>{}%00 ü'],
    ])('never throws for %s', async (_label, token) => {
      const verifier = await makeVerifier();
      const result = await verifier.verify(token, CTX);
      expect(VALID).toContain(result);
    });

    it('never throws for an empty context', async () => {
      const verifier = await makeVerifier();
      expect(VALID).toContain(await verifier.verify('t', { action: '', remoteIpHash: '' }));
    });
  });
}
