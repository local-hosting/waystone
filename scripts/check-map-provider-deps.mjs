#!/usr/bin/env node
/**
 * Map vendor SDKs are optional peers (+ dev) — not runtime dependencies on published graphs.
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** @type {readonly string[]} */
const OPTIONAL_PROVIDER_PEERS = [
  '@maptiler/sdk',
  '@protomaps/basemaps',
  'mapbox-gl',
];

/**
 * @param {string} label
 * @param {string} manifestPath
 */
function checkManifest(label, manifestPath) {
  const pkg = JSON.parse(readFileSync(manifestPath, 'utf8'));
  /** @type {string[]} */
  const failures = [];
  const deps = new Set(Object.keys(pkg.dependencies ?? {}).filter((k) => OPTIONAL_PROVIDER_PEERS.includes(k)));
  const peers = new Set(Object.keys(pkg.peerDependencies ?? {}).filter((k) => OPTIONAL_PROVIDER_PEERS.includes(k)));
  const dev = new Set(Object.keys(pkg.devDependencies ?? {}).filter((k) => OPTIONAL_PROVIDER_PEERS.includes(k)));

  for (const name of OPTIONAL_PROVIDER_PEERS) {
    if (deps.has(name)) {
      failures.push(`${label}: dependencies must not include "${name}" (optional peer)`);
    }
    if (!peers.has(name)) {
      failures.push(`${label}: missing peerDependencies["${name}"]`);
    }
    if (pkg.peerDependenciesMeta?.[name]?.optional !== true) {
      failures.push(`${label}: peerDependenciesMeta["${name}"].optional must be true`);
    }
    if (!dev.has(name)) {
      failures.push(`${label}: missing devDependencies["${name}"] (monorepo / tests)`);
    }
  }

  return failures;
}

/** @type {string[]} */
const failures = [];

const rootPkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
for (const key of Object.keys(rootPkg.dependencies ?? {})) {
  if (key.startsWith('@types/')) {
    failures.push(`waystone root: @types packages must be devDependencies only (found dependencies["${key}"])`);
  }
}

failures.push(...checkManifest('waystone root', join(root, 'package.json')));
failures.push(
  ...checkManifest('@local-hosting/waystone-ui', join(root, 'src/ui/package.json')),
);

if (failures.length > 0) {
  console.error('[check-map-provider-deps] failed:\n');
  for (const line of failures) {
    console.error(`  - ${line}`);
  }
  process.exit(1);
}

console.log('[check-map-provider-deps] ok (optional map providers + no @types in runtime deps)');