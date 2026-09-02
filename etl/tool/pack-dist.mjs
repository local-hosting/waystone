/**
 * Write publish-meta.json beside data/publish for CI artifact provenance.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { resolveShapesCdnRoot } from '../../app/cdn-root.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publishRoot = resolveShapesCdnRoot();
const indexPath = path.join(publishRoot, 'index.json');

if (!fs.existsSync(indexPath)) {
  console.error('pack:dist missing publish tree — run yarn dist first');
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
let gitCommit = process.env.GITHUB_SHA?.trim();
if (!gitCommit) {
  try {
    gitCommit = execSync('git rev-parse HEAD', { cwd: repoRoot, encoding: 'utf8' }).trim();
  } catch {
    gitCommit = undefined;
  }
}

const meta = {
  packageId: manifest.packageId ?? 'shapes',
  builtAt: manifest.builtAt ?? null,
  gitCommit: gitCommit ?? null,
  gitRef: process.env.GITHUB_REF?.trim() ?? null,
  packedAt: new Date().toISOString(),
  publishRoot: path.relative(repoRoot, publishRoot) || '.',
};

const metaPath = path.join(repoRoot, 'dist', 'publish-meta.json');
fs.mkdirSync(path.dirname(metaPath), { recursive: true });
fs.writeFileSync(metaPath, `${JSON.stringify(meta, null, 2)}\n`);
console.log(`pack:dist wrote ${metaPath}`);
