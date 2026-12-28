#!/usr/bin/env node
/**
 * Smoke: root export map exposes spatial / map consumer subpaths.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const pkg = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8'));

function pickRuntime(conditions) {
  if (typeof conditions === 'string') return conditions;
  return conditions.import ?? conditions.default ?? conditions.require ?? null;
}

function resolveKey(exportKey, depth = 0) {
  if (depth > 8) return null;
  const entry = pkg.exports?.[exportKey];
  if (!entry) return null;
  const runtime = pickRuntime(entry);
  if (typeof runtime !== 'string' || !runtime.startsWith('./')) return null;
  const abs = join(repoRoot, runtime);
  if (existsSync(abs)) return runtime;
  if (pkg.exports?.[runtime]) return resolveKey(runtime, depth + 1);
  return runtime;
}

const required = [
  './h3',
  './core/geojson',
  './ui/theme.css',
  './ui/elements-lite',
  './ui/elements-lite/register',
  './ui/elements-lite/mapbox',
  './ui/config/tile-cdn',
  './service/types/api-composite',
];

for (const key of required) {
  assert.ok(pkg.exports?.[key], `missing export ${key}`);
  const runtime = resolveKey(key);
  assert.ok(runtime, `no runtime path for ${key}`);
  if (runtime.startsWith('./') && !pkg.exports[runtime]) {
    assert.ok(existsSync(join(repoRoot, runtime)), `${key} target missing: ${runtime}`);
  }
}

console.log('consumer-export-surface: ok');