import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const repoRoot = path.resolve(srcRoot, '..');

const FW_SHAPES_PUBLISH_ROOT_ENV_KEYS = ['FW_SHAPES_PUBLISH_ROOT'];

function firstProcessEnv(keys) {
  for (const key of keys) {
    const value = process.env[key]?.trim();
    if (value) return value;
  }
  return undefined;
}

/** CDN publish tree — default `<repo>/data/publish`. Override with `FW_SHAPES_PUBLISH_ROOT`. */
export function resolveShapesCdnRoot() {
  const env = firstProcessEnv(FW_SHAPES_PUBLISH_ROOT_ENV_KEYS);
  if (env) return path.resolve(env);
  return path.join(repoRoot, 'data', 'publish');
}

function hasGlobeIndex(root) {
  return fs.existsSync(path.join(root, 'index.json'));
}

/** Prefer publish tree when `index.json` exists; else repo `dist/`. */
export function resolveShapesCdnRootWithLegacyFallback() {
  const publishRoot = resolveShapesCdnRoot();
  if (hasGlobeIndex(publishRoot)) {
    return publishRoot;
  }

  const repoDist = path.join(repoRoot, 'dist');
  if (repoDist !== publishRoot && hasGlobeIndex(repoDist)) {
    return repoDist;
  }

  return publishRoot;
}
