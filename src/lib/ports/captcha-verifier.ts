// Bot-check port (docs/03 A4, docs/04 A4.2). The Turnstile adapter implements it.
//   verified            a good token
//   invalid             a bad, expired, reused or mismatched token: the request is refused (403)
//   unverified_outage   the verifier could not be reached: continue, but protect the paid channels
//   test                the always-pass development keys

export type CaptchaResult = "verified" | "invalid" | "unverified_outage" | "test";

export interface CaptchaVerifier {
  verify(token: string, ctx: { action: string; remoteIpHash: string }): Promise<CaptchaResult>;
}
