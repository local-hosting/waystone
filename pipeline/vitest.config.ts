import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import {
  readPackageExports,
  resolveGeokitPackageRoot,
  resolvePackageExportPath,
} from './src/lib/geokit-package-root.js';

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
type ExportEntry = string | { source?: string; import?: string; default?: string };

function buildGeokitAliases(): Array<{ find: string; replacement: string }> {
  const aliases: Array<{ find: string; replacement: string }> = [];
  const uiRoot = resolveGeokitPackageRoot('@geokit/ui');
  const preferSource = fs.existsSync(path.join(uiRoot, 'src', 'index.ts'));

  for (const [key, entry] of Object.entries(readPackageExports(uiRoot))) {
    if (key === '.') continue;
    const resolved = resolvePackageExportPath(uiRoot, entry, preferSource);
    if (!resolved) continue;
    aliases.push({
      find: `@geokit/ui/${key.slice(2)}`,
      replacement: resolved,
    });
  }

  const coreRoot = resolveGeokitPackageRoot('@geokit/core');
  const coreH3 = resolvePackageExportPath(coreRoot, readPackageExports(coreRoot)['./h3'] ?? '', preferSource);
  if (coreH3) {
    aliases.push({ find: '@geokit/core/h3', replacement: coreH3 });
  }

  const crosswalkRoot = resolveGeokitPackageRoot('@geokit/crosswalk');
  const crosswalkEntry = resolvePackageExportPath(
    crosswalkRoot,
    readPackageExports(crosswalkRoot)['.'] ?? '',
    preferSource
  );
  if (crosswalkEntry) {
    aliases.push({ find: '@geokit/crosswalk', replacement: crosswalkEntry });
  }

  return aliases.sort((a, b) => b.find.length - a.find.length);
}

const RESOLVE_CONFIG = {
  conditions: ['source', 'import', 'module', 'browser', 'default'],
  alias: buildGeokitAliases(),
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
