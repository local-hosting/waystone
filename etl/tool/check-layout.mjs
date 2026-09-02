#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ALLOWED_DIRS = new Set(['app', 'etl', 'data', '.github']);
const ALLOWED_FILES = new Set(['package.json','yarn.lock','.yarnrc.yml','vercel.json','middleware.ts','.gitignore','.vercelignore','README.md']);
const ALLOWED_DOT = new Set(['.git', '.yarn', '.vercel', '.cursor']);
const errors = [];

for (const name of fs.readdirSync(ROOT)) {
  if (name === 'node_modules' || name === '.DS_Store' || name === '.env.local') continue;
  const stat = fs.statSync(path.join(ROOT, name));
  if (stat.isDirectory()) {
    if (!ALLOWED_DIRS.has(name) && !ALLOWED_DOT.has(name)) errors.push(`unexpected directory: ${name}`);
    continue;
  }
  if (!ALLOWED_FILES.has(name) && !name.startsWith('.')) errors.push(`unexpected file: ${name}`);
}
if (fs.existsSync(path.join(ROOT, '.npmrc'))) errors.push('.npmrc should be deleted');

if (errors.length) {
  console.error('layout check failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log('layout ok');
