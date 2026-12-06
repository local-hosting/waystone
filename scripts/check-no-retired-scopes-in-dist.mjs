#!/usr/bin/env node
/**
 * Fail when compiled dist still references non-@local-hosting waystone package scopes.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const CANONICAL_SCOPE = '@local-hosting/waystone';
const FOREIGN_WAYSTONE_SCOPE = /@[\w-]+\/waystone/g;
const EXT = new Set(['.js', '.cjs', '.mjs', '.d.ts']);

function foreignWaystoneScopesIn(text) {
  const found = new Set();
  for (const match of text.matchAll(FOREIGN_WAYSTONE_SCOPE)) {
    if (match[0] !== CANONICAL_SCOPE) {
      found.add(match[0]);
    }
  }
  return [...found];
}

function walkDist(dir, hits) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDist(path, hits);
      continue;
    }
    const ext = entry.name.slice(entry.name.lastIndexOf('.'));
    if (!EXT.has(ext)) continue;
    let text;
    try {
      text = readFileSync(path, 'utf8');
    } catch {
      continue;
    }
    for (const needle of foreignWaystoneScopesIn(text)) {
      hits.push({ path, needle });
    }
  }
}

function collectDistRoots(start) {
  const roots = [];
  const stack = [start];
  while (stack.length) {
    const dir = stack.pop();
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name === 'node_modules') continue;
      const path = join(dir, entry.name);
      if (entry.name === 'dist') {
        roots.push(path);
        continue;
      }
      stack.push(path);
    }
  }
  return roots;
}

const hits = [];
for (const distRoot of collectDistRoots(join(root, 'src'))) {
  walkDist(distRoot, hits);
}

if (hits.length > 0) {
  console.error('[check-no-retired-scopes-in-dist] non-canonical waystone scopes in dist:\n');
  for (const { path, needle } of hits) {
    console.error(`  ${needle}\n    ${path.replace(`${root}/`, '')}`);
  }
  console.error('\nRun `yarn build` (or rebuild affected packages) in waystone.');
  process.exit(1);
}

console.log('[check-no-retired-scopes-in-dist] ok');