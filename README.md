# Telangana eNotary

Next.js 16.5 website for Telangana eNotary (Shree Krishna Non Judicial Stamp). Read `AGENTS.md`, `.kiro/steering/*.md` and `docs/` before changing code.

Requires Node.js ≥ 22.21 (Node 24 recommended).

```bash
npm ci
npm run dev
```

## Quality gates

```bash
npm run typecheck && npm run lint && npm run check:forbidden && npm run test \
  && npm run build && npm run check:forbidden:build && npm run check:budgets
```

`npm run budgets:record-baseline` re-freezes the shared first-load JS baseline in `scripts/budgets.baseline.json`. Do this only with an agreed reason, because the baseline +5 % is the CI limit.
