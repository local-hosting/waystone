import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const repoRoot = path.resolve(srcRoot, '..');

/**
 * Globe publish tree — `FIELDWISE_DATA_HOME/shapes/publish` by default (no repo `dist/` symlink).
 * Override with `FW_SHAPES_PUBLISH_ROOT`.
 */
const FW_SHAPES_PUBLISH_ROOT_ENV_KEYS = ['FW_SHAPES_PUBLISH_ROOT'];

function firstProcessEnv(keys) {
  for (const key of keys) {
    const value = process.env[key]?.trim();
    if (value) return value;
  }
  return undefined;
}

export function resolveShapesCdnRoot() {
  const env = firstProcessEnv(FW_SHAPES_PUBLISH_ROOT_ENV_KEYS);
  if (env) return path.resolve(env);

  const dataHome = process.env.FIELDWISE_DATA_HOME?.trim()
    ? path.resolve(process.env.FIELDWISE_DATA_HOME)
    : path.join(os.homedir(), '.fieldwise');
  return path.join(dataHome, 'shapes', 'publish');
}

function hasGlobeIndex(root) {
  return fs.existsSync(path.join(root, 'index.json'));
}

/** Prefer publish tree when `index.json` exists; else legacy `shapes/cdn`, repo `dist/`. */
export function resolveShapesCdnRootWithLegacyFallback() {
  const publishRoot = resolveShapesCdnRoot();
  if (hasGlobeIndex(publishRoot)) {
    return publishRoot;
  }

  const dataHome = process.env.FIELDWISE_DATA_HOME?.trim()
    ? path.resolve(process.env.FIELDWISE_DATA_HOME)
    : path.join(os.homedir(), '.fieldwise');
  const legacyCdnRoot = path.join(dataHome, 'shapes', 'cdn');
  if (hasGlobeIndex(legacyCdnRoot)) {
    return legacyCdnRoot;
  }

  const legacyDist = path.join(repoRoot, 'dist');
  if (hasGlobeIndex(legacyDist)) {
    return legacyDist;
  }

  return publishRoot;
}
