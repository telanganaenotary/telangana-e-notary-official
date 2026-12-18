import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'server-only': fileURLToPath(
        new URL('./node_modules/server-only/empty.js', import.meta.url),
      ),
    },
  },
  test: {
    environment: 'node',
    include: [
      'tests/unit/**/*.test.{ts,tsx}',
      'tests/contract/**/*.test.ts',
      'scripts/check-catalogue.ts',
    ],
    // Coverage gate for the domain layer (docs/08 Day 6): run with 'npx vitest run --coverage'.
    coverage: {
      provider: 'v8',
      include: ['src/lib/domain/**'],
      thresholds: { lines: 90 },
    },
  },
});
