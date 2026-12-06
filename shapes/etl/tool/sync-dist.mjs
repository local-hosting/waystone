/**
 * Ensure repo data/publish/ matches the publish tree for Vercel CLI archive deploys.
 * When `yarn dist` writes directly to repo data/publish/, this is a fast verify-only step.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolveShapesCdnRoot } from '../../app/cdn-root.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const publishRoot = path.resolve(resolveShapesCdnRoot());
const distRoot = path.resolve(path.join(repoRoot, 'dist'));

if (!fs.existsSync(path.join(publishRoot, 'index.json'))) {
  console.error('sync:dist missing publish tree — run yarn dist first');
  process.exit(1);
}

if (publishRoot === distRoot) {
  console.log(`sync:dist publish already at ${distRoot}`);
  process.exit(0);
}

if (fs.existsSync(distRoot)) {
  const stat = fs.lstatSync(distRoot);
  if (stat.isSymbolicLink()) {
    fs.unlinkSync(distRoot);
  }
}

fs.mkdirSync(distRoot, { recursive: true });

const rsync = spawnSync(
  'rsync',
  ['-a', '--delete', `${publishRoot}/`, `${distRoot}/`],
  { stdio: 'inherit' }
);

if (rsync.status !== 0) {
  console.error('sync:dist rsync failed — is rsync installed?');
  process.exit(rsync.status ?? 1);
}

console.log(`sync:dist ${publishRoot} → ${distRoot}`);
