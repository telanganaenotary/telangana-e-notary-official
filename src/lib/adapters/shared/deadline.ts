import "server-only";

// One bounded provider call, shared by every vendor adapter (docs/04 A9, src/lib/timeouts.ts).
//
// `runBounded` gives `run` its own AbortSignal, aborts it when the deadline passes or when the
// caller's signal aborts, and stops waiting at that moment even if `run` ignores its signal. A call
// that fails by itself rejects as usual, so the adapter decides how to map the error.
//
// It uses `setTimeout` rather than `AbortSignal.timeout` so tests can drive the deadline with fake timers.

export type Bounded<T> =
  | { readonly kind: "done"; readonly value: T }
  | { readonly kind: "timeout" }
  | { readonly kind: "aborted" };

export async function runBounded<T>(
  ms: number,
  run: (signal: AbortSignal) => Promise<T>,
  outer?: AbortSignal,
): Promise<Bounded<T>> {
  if (outer?.aborted) return { kind: "aborted" };

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onOuterAbort: (() => void) | undefined;

  const stop = new Promise<Bounded<never>>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve({ kind: "timeout" });
    }, ms);
    if (outer) {
      onOuterAbort = () => {
        controller.abort();
        resolve({ kind: "aborted" });
      };
      outer.addEventListener("abort", onOuterAbort, { once: true });
    }
  });

  try {
    // `new Promise` also turns a synchronous throw from `run` into a rejection.
    const work = new Promise<T>((resolve) => resolve(run(controller.signal))).then(
      (value): Bounded<T> => ({ kind: "done", value }),
    );
    // If the deadline wins, a later rejection of `work` must not surface as an unhandled rejection.
    work.catch(() => undefined);
    return await Promise.race([work, stop]);
  } finally {
    clearTimeout(timer);
    if (outer && onOuterAbort) outer.removeEventListener("abort", onOuterAbort);
  }
}
