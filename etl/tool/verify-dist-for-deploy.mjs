/**
 * Verify local publish/dist tree before CLI Vercel deploy.
 * Usage: node scripts/verify-dist-for-deploy.mjs [--strict]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveShapesCdnRootWithLegacyFallback } from '../../app/cdn-root.mjs';
import { isShapesCdnLegacyCompatEnabled } from '../../app/edge/legacy-compat.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const strict = process.argv.includes('--strict');

function fail(message) {
  console.error(`verify:dist ${message}`);
  process.exit(1);
}

function warn(message) {
  console.warn(`verify:dist warning: ${message}`);
}

const publishRoot = resolveShapesCdnRootWithLegacyFallback();
const distLink = path.join(repoRoot, 'dist');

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
  'country/us/market/dma/index.json',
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

if (fs.existsSync(distLink)) {
  const stat = fs.lstatSync(distLink);
  if (stat.isSymbolicLink()) {
    const target = fs.realpathSync(distLink);
    if (target !== publishRoot) {
      warn(`dist symlink → ${target} but publish root is ${publishRoot}`);
    }
    warn(
      'dist is a symlink — run yarn sync:dist before yarn deploy so Vercel archive includes files'
    );
  }
} else if (strict && publishRoot !== path.resolve(distLink)) {
  warn('dist/ missing — prebuilt deploy uses publish root directly; run yarn sync:dist if you need dist/');
}

console.log(`verify:dist OK — ${publishRoot}`);
if (manifest?.builtAt) console.log(`  builtAt: ${manifest.builtAt}`);
