import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { buildGeokitViteAliases } from './src/lib/geokit-package-root.js';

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
    include: [`tests/unit/${step}/**/*.test.ts`],
  })),
  {
    name: 'unit:runtime',
    include: ['tests/unit/runtime/**/*.test.ts'],
  },
  {
    name: 'unit:shared',
    include: [
      'tests/unit/shared/**/*.test.ts',
      'tests/unit/adapters/**/*.test.ts',
      'tests/unit/export/**/*.test.ts',
      'tests/unit/tenant/**/*.test.ts',
    ],
  },
  {
    name: 'integration',
    include: ['tests/integration/**/*.test.ts'],
  },
] as const;

const pipelineRoot = path.dirname(fileURLToPath(import.meta.url));

const RESOLVE_CONFIG = {
  conditions: ['source', 'import', 'module', 'browser', 'default'],
  alias: buildGeokitViteAliases(),
} as const;

export default defineConfig({
  resolve: RESOLVE_CONFIG,
  test: {
    projects: TEST_PROJECTS.map(({ name, include }) => ({
      resolve: RESOLVE_CONFIG,
      test: {
        name,
        root: pipelineRoot,
        include,
      },
    })),
  },
});
