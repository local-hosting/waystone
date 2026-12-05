import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createConsumerPortalResolve } from 'foothold/vite';
import { defineConfig } from 'vitest/config';

const STEP_UNITS = [
  '01-ingest',
  '02-extract',
  '03-normalize',
  '04-crosswalk',
  '05-shard',
  '06-derive',
  '07-validate',
] as const;

const TEST_PROJECTS = [
  ...STEP_UNITS.map((step) => ({
    name: `unit:${step}`,
    include: [`test/unit/${step}/**/*.test.ts`],
  })),
  {
    name: 'unit:runtime',
    include: ['test/unit/runtime/**/*.test.ts'],
  },
  {
    name: 'unit:shared',
    include: [
      'test/unit/shared/**/*.test.ts',
      'test/unit/adapters/**/*.test.ts',
      'test/unit/export/**/*.test.ts',
      'test/unit/tenant/**/*.test.ts',
    ],
  },
  {
    name: 'integration',
    include: ['test/integration/**/*.test.ts'],
  },
] as const;

const etlRoot = path.dirname(fileURLToPath(import.meta.url));
const shapesRoot = path.resolve(etlRoot, '..');

const { vitePlugin } = createConsumerPortalResolve(shapesRoot, {
  scopePattern: /^@local-hosting\/geokit/,
  name: 'shapes-vitest-geokit-exports',
});

const RESOLVE_CONFIG = {
  preserveSymlinks: true,
  conditions: ['source', 'development', 'import', 'module', 'browser', 'default'],
} as const;

export default defineConfig({
  plugins: [vitePlugin],
  resolve: RESOLVE_CONFIG,
  test: {
    projects: TEST_PROJECTS.map(({ name, include }) => ({
      plugins: [vitePlugin],
      resolve: RESOLVE_CONFIG,
      test: {
        name,
        root: etlRoot,
        include,
      },
    })),
  },
});