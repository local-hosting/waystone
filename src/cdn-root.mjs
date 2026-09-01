import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const repoRoot = path.resolve(srcRoot, '..');

/**
 * Globe publish tree — `<repo>/dist/publish` by default.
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

function resolveShapesWorkspaceRoot() {
  const env =
    process.env.SHAPES_WORKSPACE_ROOT?.trim() ?? process.env.FIELDWISE_SHAPES_WORKSPACE?.trim();
  if (env) return path.resolve(env);
  return path.join(repoRoot, 'dist');
}

function legacyFieldwisePublishRoot() {
  const dataHome = process.env.FIELDWISE_DATA_HOME?.trim()
    ? path.resolve(process.env.FIELDWISE_DATA_HOME)
    : path.join(os.homedir(), '.fieldwise');
  return path.join(dataHome, 'shapes', 'publish');
}

export function resolveShapesCdnRoot() {
  const env = firstProcessEnv(FW_SHAPES_PUBLISH_ROOT_ENV_KEYS);
  if (env) return path.resolve(env);

  const workspacePublish = path.join(resolveShapesWorkspaceRoot(), 'publish');
  if (fs.existsSync(path.join(workspacePublish, 'index.json'))) {
    return workspacePublish;
  }

  const legacyPublish = legacyFieldwisePublishRoot();
  if (fs.existsSync(path.join(legacyPublish, 'index.json'))) {
    return legacyPublish;
  }

  return workspacePublish;
}

function hasGlobeIndex(root) {
  return fs.existsSync(path.join(root, 'index.json'));
}

/** Prefer repo publish tree when `index.json` exists; else legacy `~/.fieldwise/shapes/publish`. */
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

  return publishRoot;
}
