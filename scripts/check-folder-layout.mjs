#!/usr/bin/env node
/**
 * Assert Utils vs UI folder layout (waystone + optional waystone-swift sibling).
 */
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const waystoneRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const swiftRoot = resolve(waystoneRoot, '../waystone-swift');

/** @param {string} dir @param {(name: string) => boolean} filter */
function childDirs(dir, filter = () => true) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && filter(d.name))
    .map((d) => d.name)
    .sort();
}

const failures = [];

const waystoneRequired = [
  'src/core/utils',
  'src/core/utils/camera',
  'src/core/utils/viewport',
  'src/core/utils/map-runtime',
  'src/core/utils/selection',
  'src/core/utils/isochrone',
  'src/core/utils/timeline',
  'src/core/utils/replay',
  'src/core/utils/csv',
  'src/core/contract',
  'src/h3/src',
  'src/ui',
  'src/service',
  'src/mcp',
  'src/providers',
];

for (const rel of waystoneRequired) {
  if (!existsSync(join(waystoneRoot, rel))) {
    failures.push(`waystone: missing ${rel}`);
  }
}

const tsUtils = childDirs(join(waystoneRoot, 'src/core/utils'));
const parityUtils = new Set([
  'bounds',
  'bearing',
  'buffer',
  'centroid',
  'containment',
  'conversions',
  'coordinates',
  'area',
  'distance',
  'geohash',
  'geojson',
  'length',
  'interpolation',
  'turf',
]);

for (const name of parityUtils) {
  if (!tsUtils.includes(name)) {
    failures.push(`waystone: src/core/utils/${name} missing (parity Utils domain)`);
  }
}

if (existsSync(swiftRoot)) {
  const swiftRequired = [
    'Sources/WaystoneCore/Utils',
    'Sources/WaystoneContract',
    'Sources/WaystoneUI/Components',
    'Sources/WaystoneUIMapbox/Components',
  ];
  for (const rel of swiftRequired) {
    if (!existsSync(join(swiftRoot, rel))) {
      failures.push(`waystone-swift: missing ${rel}`);
    }
  }

  const swiftUtils = childDirs(join(swiftRoot, 'Sources/WaystoneCore/Utils'));
  for (const name of parityUtils) {
    if (!swiftUtils.includes(name)) {
      failures.push(`waystone-swift: WaystoneCore/Utils/${name} missing (parity Utils domain)`);
    }
  }
  if (swiftUtils.includes('h3') && !existsSync(join(waystoneRoot, 'src/h3/src'))) {
    failures.push('waystone: src/h3/src missing but Swift has Utils/h3');
  }
} else {
  console.warn('[check-folder-layout] waystone-swift sibling not found — skipping Swift checks');
}

if (failures.length > 0) {
  console.error('[check-folder-layout] failures:\n' + failures.map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}

console.log('[check-folder-layout] ok');