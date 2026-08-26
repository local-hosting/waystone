import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
const geokitPackages = path.resolve(pipelineRoot, '../../geokit/packages');

type ExportEntry = string | { source?: string; import?: string; default?: string };

function readPackageExports(packageRoot: string): Record<string, ExportEntry> {
  const pkgPath = path.join(packageRoot, 'package.json');
  if (!fs.existsSync(pkgPath)) return {};
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
    exports?: Record<string, ExportEntry>;
  };
  return pkg.exports ?? {};
}

function exportSourcePath(packageRoot: string, entry: ExportEntry): string | null {
  if (typeof entry === 'string') return null;
  const rel = entry.source ?? entry.import ?? entry.default;
  if (!rel || typeof rel !== 'string' || !/\.(?:[cm]?[jt]s)$/.test(rel)) return null;
  const resolved = path.join(packageRoot, rel);
  return fs.existsSync(resolved) ? resolved : null;
}

function buildGeokitAliases(): Array<{ find: string; replacement: string }> {
  const aliases: Array<{ find: string; replacement: string }> = [];
  const uiRoot = path.join(geokitPackages, 'ui');

  for (const [key, entry] of Object.entries(readPackageExports(uiRoot))) {
    if (key === '.') continue;
    const resolved = exportSourcePath(uiRoot, entry);
    if (!resolved) continue;
    aliases.push({
      find: `@geokit/ui/${key.slice(2)}`,
      replacement: resolved,
    });
  }

  const coreH3 = exportSourcePath(
    path.join(geokitPackages, 'core'),
    readPackageExports(path.join(geokitPackages, 'core'))['./h3'] ?? ''
  );
  if (coreH3) {
    aliases.push({ find: '@geokit/core/h3', replacement: coreH3 });
  }

  aliases.push({
    find: '@geokit/crosswalk',
    replacement: path.join(geokitPackages, 'crosswalk/src/index.ts'),
  });

  const apiTypes = path.join(geokitPackages, 'api/src/providers/types.ts');
  if (fs.existsSync(apiTypes)) {
    aliases.push({ find: '@geokit/api/types', replacement: apiTypes });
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
