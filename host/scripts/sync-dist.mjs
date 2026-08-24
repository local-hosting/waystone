/**
 * Copy publish tree into repo dist/ for Vercel CLI archive deploys.
 * Symlinks are not included reliably in vercel --archive=tgz uploads.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveShapesCdnRoot } from '../cdn-root.mjs';

const hostRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(hostRoot, '..');
const publishRoot = resolveShapesCdnRoot();
const distRoot = path.join(repoRoot, 'dist');

if (!fs.existsSync(path.join(publishRoot, 'index.json'))) {
  console.error('sync:dist missing publish tree — run yarn dist first');
  process.exit(1);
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
