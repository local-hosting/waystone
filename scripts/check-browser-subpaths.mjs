#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8'));
const failures = [];

const forbiddenPrefixes = [
  './src/',
  './dist/',
  './node_modules/',
];

for (const [subpath, conditions] of Object.entries(pkg.exports ?? {})) {
  if (subpath === './package.json') continue;
  if (forbiddenPrefixes.some((prefix) => subpath.startsWith(prefix))) {
    failures.push(`${subpath}: forbidden internal export`);
  }
  if (subpath.includes('*')) {
    failures.push(`${subpath}: wildcard export is not allowed`);
  }
  if (!subpath.startsWith('./core/') &&
      !subpath.startsWith('./service/') &&
      !subpath.startsWith('./ui/') &&
      !subpath.startsWith('./h3') &&
      !subpath.startsWith('./env') &&
      !subpath.startsWith('./formats') &&
      !subpath.startsWith('./mcp') &&
      !subpath.startsWith('./crosswalk') &&
      !subpath.startsWith('./foursquare') &&
      !subpath.startsWith('./google') &&
      !subpath.startsWith('./mapbox') &&
      !subpath.startsWith('./maptiler') &&
      !subpath.startsWith('./here') &&
      !subpath.startsWith('./osm') &&
      !subpath.startsWith('./esri') &&
      subpath !== './core' &&
      subpath !== './service' &&
      subpath !== './ui' &&
      subpath !== './h3' &&
      subpath !== './env' &&
      subpath !== './formats' &&
      subpath !== './mcp' &&
      subpath !== './crosswalk' &&
      subpath !== './foursquare' &&
      subpath !== './google' &&
      subpath !== './mapbox' &&
      subpath !== './maptiler' &&
      subpath !== './here' &&
      subpath !== './osm' &&
      subpath !== './esri') {
    failures.push(`${subpath}: export is outside approved public slices`);
  }
  if (!conditions || typeof conditions !== 'object' || Array.isArray(conditions)) {
    failures.push(`${subpath}: export conditions must be an object`);
  }
}

if (failures.length > 0) {
  console.error('[check-browser-subpaths] failures:\n' + failures.map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}

console.log('[check-browser-subpaths] ok');
