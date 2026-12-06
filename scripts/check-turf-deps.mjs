#!/usr/bin/env node
/**
 * Turf packages in package.json must match imports under src/core/utils/turf/deps/
 * and optional @turf/buffer from buffer-turf.ts (optional peer + dev — not a runtime dependency).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const depsDir = join(root, 'src/core/utils/turf/deps');
const bufferTurf = join(root, 'src/core/utils/buffer/buffer-turf.ts');
const forbiddenPath = join(depsDir, 'browser-forbidden.ts');

const OPTIONAL_RUNTIME_PEERS = new Set(['@turf/buffer']);

/** @returns {Set<string>} */
function collectTurfImportsFromSources() {
  const files = [
    ...readdirSync(depsDir)
      .filter((name) => name.endsWith('.ts') && name !== 'browser-forbidden.ts')
      .map((name) => join(depsDir, name)),
    bufferTurf,
  ];
  /** @type {Set<string>} */
  const pkgs = new Set();
  const patterns = [
    /from\s+['"](@turf\/[^'"]+)['"]/g,
    /require\(['"](@turf\/[^'"]+)['"]\)/g,
  ];
  for (const file of files) {
    const src = readFileSync(file, 'utf8');
    for (const re of patterns) {
      re.lastIndex = 0;
      let match = re.exec(src);
      while (match) {
        pkgs.add(match[1]);
        match = re.exec(src);
      }
    }
  }
  return pkgs;
}

/** @param {string} manifestPath */
function readManifest(manifestPath) {
  return JSON.parse(readFileSync(manifestPath, 'utf8'));
}

/**
 * @param {string} label
 * @param {string} manifestPath
 * @param {Set<string>} runtimeDeps
 * @param {Set<string>} optionalPeers
 */
function checkManifest(label, manifestPath, runtimeDeps, optionalPeers) {
  const pkg = readManifest(manifestPath);
  /** @type {Record<'dependencies' | 'peerDependencies' | 'devDependencies', Set<string>>} */
  const declared = {
    dependencies: new Set(),
    peerDependencies: new Set(),
    devDependencies: new Set(),
  };
  for (const section of Object.keys(declared)) {
    const block = pkg[section];
    if (!block || typeof block !== 'object') continue;
    for (const name of Object.keys(block)) {
      if (name.startsWith('@turf/')) declared[section].add(name);
    }
  }

  /** @type {string[]} */
  const failures = [];

  for (const name of runtimeDeps) {
    if (!declared.dependencies.has(name)) {
      failures.push(`${label}: missing dependencies["${name}"]`);
    }
  }

  for (const name of optionalPeers) {
    if (!declared.peerDependencies.has(name)) {
      failures.push(`${label}: missing peerDependencies["${name}"]`);
    }
    if (pkg.peerDependenciesMeta?.[name]?.optional !== true) {
      failures.push(`${label}: peerDependenciesMeta["${name}"].optional must be true`);
    }
    if (!declared.devDependencies.has(name)) {
      failures.push(`${label}: missing devDependencies["${name}"] (monorepo / tests)`);
    }
    if (declared.dependencies.has(name)) {
      failures.push(`${label}: "${name}" must not be a dependency (optional peer only)`);
    }
  }

  const allowed = new Set([...runtimeDeps, ...optionalPeers]);
  for (const section of ['dependencies', 'peerDependencies', 'devDependencies']) {
    for (const name of declared[section]) {
      if (!allowed.has(name)) {
        failures.push(`${label}: unexpected ${section}["${name}"] (not in turf/deps imports)`);
      }
    }
  }

  for (const name of declared.dependencies) {
    if (!runtimeDeps.has(name)) {
      failures.push(`${label}: extra dependencies["${name}"]`);
    }
  }

  return failures;
}

const imports = collectTurfImportsFromSources();
const optionalPeers = new Set([...imports].filter((p) => OPTIONAL_RUNTIME_PEERS.has(p)));
const runtimeDeps = new Set([...imports].filter((p) => !OPTIONAL_RUNTIME_PEERS.has(p)));

const forbiddenSrc = readFileSync(forbiddenPath, 'utf8');
const forbiddenMatch = forbiddenSrc.match(/TURF_BROWSER_FORBIDDEN\s*=\s*\[([\s\S]*?)\]\s*as const/);
if (!forbiddenMatch) {
  console.error('[check-turf-deps] could not parse TURF_BROWSER_FORBIDDEN');
  process.exit(1);
}
const forbidden = [...forbiddenMatch[1].matchAll(/'(@turf\/[^']+)'/g)].map((m) => m[1]);
for (const name of forbidden) {
  if (runtimeDeps.has(name)) {
    console.error(`[check-turf-deps] ${name} is browser-forbidden but listed as a runtime turf import`);
    process.exit(1);
  }
}

const manifests = [
  ['waystone root', join(root, 'package.json')],
  ['@local-hosting/waystone-core', join(root, 'src/core/package.json')],
];

/** @type {string[]} */
const failures = [];
for (const [label, path] of manifests) {
  failures.push(...checkManifest(label, path, runtimeDeps, optionalPeers));
}

if (failures.length > 0) {
  console.error('[check-turf-deps] failed:\n');
  for (const line of failures) {
    console.error(`  - ${line}`);
  }
  console.error(
    '\nRuntime imports:',
    [...runtimeDeps].sort().join(', ') || '(none)',
    '\nOptional peers:',
    [...optionalPeers].sort().join(', ') || '(none)',
  );
  process.exit(1);
}

console.log(
  `[check-turf-deps] ok (${runtimeDeps.size} runtime, ${optionalPeers.size} optional peer)`,
);