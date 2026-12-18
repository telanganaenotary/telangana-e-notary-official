// Exhaustiveness check for `switch` on a discriminant (tech.md A3). If a new member is added to the
// union, the call site stops compiling. The message carries only the type name, never the value, so
// no input can leak into logs.
export function assertNever(value: never): never {
  throw new Error(`Unhandled case in exhaustive switch (${typeof value})`);
}
