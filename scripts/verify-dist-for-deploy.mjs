/**
 * Verify local publish/dist tree before CLI Vercel deploy.
 * Usage: node scripts/verify-dist-for-deploy.mjs [--strict]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveShapesCdnRootWithLegacyFallback } from '../src/cdn-root.mjs';
import { isShapesCdnLegacyCompatEnabled } from '../src/edge/legacy-compat.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const strict = process.argv.includes('--strict');

function fail(message) {
  console.error(`verify:dist ${message}`);
  process.exit(1);
}

function warn(message) {
  console.warn(`verify:dist warning: ${message}`);
}

const publishRoot = resolveShapesCdnRootWithLegacyFallback();
const repoPublishRoot = path.join(repoRoot, 'dist', 'publish');

function readJson(rel) {
  const file = path.join(publishRoot, rel);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

if (!fs.existsSync(path.join(publishRoot, 'index.json'))) {
  fail(`missing ${publishRoot}/index.json — run yarn dist`);
}

const required = [
  'index.json',
  '_edge/routes.json',
  'country/us/dma/index.json',
  'h3/index.json',
];

if (isShapesCdnLegacyCompatEnabled()) {
  required.push('markets/index.json', 'cell/layers/index.json');
}

const missing = required.filter((rel) => !fs.existsSync(path.join(publishRoot, rel)));
if (missing.length) {
  fail(`missing in publish tree (${publishRoot}): ${missing.join(', ')}`);
}

const manifest = readJson('index.json');
if (!manifest?.builtAt) {
  warn('index.json has no builtAt timestamp');
}

const h3 = readJson('h3/index.json');
if (!h3?.geometry?.bundleCount && !h3?.tiers?.length) {
  warn('h3/index.json missing geometry and crosswalk tiers');
}

if (isShapesCdnLegacyCompatEnabled()) {
  const cellCatalog = readJson('cell/layers/index.json');
  if (cellCatalog?.urlPattern !== '/cell/{cellId}.json') {
    warn('cell/layers/index.json urlPattern is not legacy /cell/{cellId}.json');
  }
}

if (strict && path.resolve(publishRoot) !== path.resolve(repoPublishRoot)) {
  fail(`publish root is ${publishRoot} — expected repo dist/publish (${repoPublishRoot})`);
}

if (strict && !fs.existsSync(repoPublishRoot)) {
  fail('repo dist/publish missing — run yarn dist');
}

console.log(`verify:dist OK — ${publishRoot}`);
if (manifest?.builtAt) console.log(`  builtAt: ${manifest.builtAt}`);
