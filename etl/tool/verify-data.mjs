/**
 * Verify repo-local ingest + compile artifacts (and optional dist/) before yarn dist.
 * Usage: node --import tsx scripts/verify-data.mjs [--strict] [--dist]
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  ingestPath,
  resolveFieldwiseDataHome,
  resolveShapesRepoRoot,
  shapesCompilePath,
  shapesPublishPath,
} from '../src/pipeline/workspace/data-home.ts';
import { isShapesCdnLegacyCompatEnabled } from '../../app/edge/legacy-compat.ts';

const strict = process.argv.includes('--strict');
const includeDist = process.argv.includes('--dist');

const PREFIX = 'verify:data';

/** @type {Array<{ id: string; file: string; hint: string; optional?: boolean }>} */
const INGEST_CHECKS = [
  {
    id: 'census-counties',
    file: path.join(ingestPath('census'), 'counties', 'all.json'),
    hint: 'yarn shapes source build us-tiger --fetch',
  },
  {
    id: 'census-states',
    file: path.join(ingestPath('census'), 'states', 'all.json'),
    hint: 'yarn shapes source build us-tiger',
  },
  {
    id: 'census-zip-h3',
    file: path.join(ingestPath('census'), 'zip-h3-index.json'),
    hint: 'yarn globe adapter build census --fetch',
  },
  {
    id: 'census-county-dma-index',
    file: path.join(ingestPath('census'), 'counties', 'index.json'),
    hint: 'yarn shapes source build us-tiger --fetch (or yarn sync:tiger-county:dma)',
    optional: true,
  },
];

const COMPILE_ROOT = shapesCompilePath('us-crosswalk');

/** @type {Array<{ id: string; file: string; hint: string; optional?: boolean }>} */
const COMPILE_CHECKS = [
  {
    id: 'crosswalk-meta',
    file: path.join(COMPILE_ROOT, 'crosswalks', 'meta.json'),
    hint: 'yarn globe pipeline --to 7',
  },
  {
    id: 'crosswalk-county-to-dma',
    file: path.join(COMPILE_ROOT, 'crosswalks', 'county-to-dma.json'),
    hint: 'yarn globe pipeline --to 7',
  },
  {
    id: 'crosswalk-dma-region',
    file: path.join(COMPILE_ROOT, 'crosswalks', 'dma-region.json'),
    hint: 'yarn globe pipeline --to 7',
  },
  {
    id: 'compile-county-shapes',
    file: path.join(COMPILE_ROOT, 'shapes', 'counties', 'all.json'),
    hint: 'yarn globe pipeline --to 7',
  },
];

/** @type {Array<{ id: string; file: string; hint: string; optional?: boolean }>} */
const DIST_CHECKS = [
  {
    id: 'dist-root-manifest',
    file: path.join(shapesPublishPath(), 'index.json'),
    hint: 'yarn dist',
  },
  {
    id: 'dist-edge-routes',
    file: path.join(shapesPublishPath(), '_edge', 'routes.json'),
    hint: 'yarn dist',
  },
  {
    id: 'dist-us-dma-index',
    file: path.join(shapesPublishPath(), 'country', 'us', 'dma', 'index.json'),
    hint: 'yarn dist (needs nielsen ingest + compile)',
  },
  {
    id: 'dist-h3-index',
    file: path.join(shapesPublishPath(), 'h3', 'index.json'),
    hint: 'yarn dist',
  },
  {
    id: 'dist-markets-index',
    file: path.join(shapesPublishPath(), 'markets', 'index.json'),
    hint: 'yarn dist --markets',
    optional: !isShapesCdnLegacyCompatEnabled(),
  },
  {
    id: 'dist-cell-layers-index',
    file: path.join(shapesPublishPath(), 'cell', 'layers', 'index.json'),
    hint: 'yarn dist:cell-layers',
    optional: !isShapesCdnLegacyCompatEnabled(),
  },
];

function hasNielsenDmaIngest() {
  const dir = ingestPath('nielsen');
  if (!fs.existsSync(dir)) return false;
  return fs
    .readdirSync(dir)
    .some((name) => name.endsWith('.json') && name !== 'index.json');
}

/**
 * @param {string} title
 * @param {Array<{ id: string; file: string; hint: string; optional?: boolean }>} checks
 */
function runTier(title, checks) {
  console.log(`${PREFIX} ${title}`);
  let missingRequired = 0;
  let missingOptional = 0;

  for (const check of checks) {
    const exists = fs.existsSync(check.file);
    const label = path.relative(resolveShapesRepoRoot(), check.file);
    if (exists) {
      console.log(`  OK   ${label}`);
      continue;
    }
    if (check.optional) {
      missingOptional += 1;
      console.log(`  opt  ${label}  → ${check.hint}`);
    } else {
      missingRequired += 1;
      console.log(`  MISS ${label}  → ${check.hint}`);
    }
  }

  return { missingRequired, missingOptional };
}

let exitCode = 0;

console.log(`${PREFIX} workspace`);
console.log(`  repo    ${resolveShapesRepoRoot()}`);
console.log(`  data    ${resolveFieldwiseDataHome()}`);
console.log(`  publish ${shapesPublishPath()}`);
console.log('');

const ingest = runTier('ingest (data/ingest)', INGEST_CHECKS);
console.log('');

if (!hasNielsenDmaIngest()) {
  console.log(`${PREFIX} nielsen`);
  console.log(`  MISS ${path.relative(resolveShapesRepoRoot(), ingestPath('nielsen'))}/*.json  → yarn globe adapter stage nielsen && yarn shapes layer build market --scheme dma --fetch`);
  ingest.missingRequired += 1;
} else {
  console.log(`${PREFIX} nielsen`);
  console.log(`  OK   ${path.relative(resolveShapesRepoRoot(), ingestPath('nielsen'))}/*.json`);
}
console.log('');

const compile = runTier('compile (data/compile/us-crosswalk)', COMPILE_CHECKS);
console.log('');

let dist = { missingRequired: 0, missingOptional: 0 };
if (includeDist) {
  dist = runTier('publish (dist/)', DIST_CHECKS);
  console.log('');
}

const missingRequired =
  ingest.missingRequired + compile.missingRequired + dist.missingRequired;
const missingOptional =
  ingest.missingOptional + compile.missingOptional + dist.missingOptional;

if (missingRequired === 0) {
  const scope = includeDist ? 'ingest, compile, and dist' : 'ingest and compile';
  console.log(`${PREFIX} OK — ${scope} ready`);
} else if (strict) {
  console.error(`${PREFIX} ${missingRequired} required artifact(s) missing`);
  exitCode = 1;
} else {
  console.warn(`${PREFIX} ${missingRequired} required artifact(s) missing (run with --strict to fail)`);
}

if (missingOptional > 0) {
  console.warn(`${PREFIX} ${missingOptional} optional artifact(s) missing`);
}

if (!includeDist && missingRequired === 0) {
  console.log(`${PREFIX} tip: add --dist to verify publish tree under dist/`);
}

process.exit(exitCode);
