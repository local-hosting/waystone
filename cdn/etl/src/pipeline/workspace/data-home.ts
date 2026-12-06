import * as path from 'path';
import { fileURLToPath } from 'node:url';

export const WAYSTONE_DATA_HOME_ENV = 'WAYSTONE_DATA_HOME';

/** CDN workspace root (`waystone/cdn/`). */
export function resolveShapesRepoRoot(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
}

/**
 * Workspace data root for ingest + compile artifacts.
 * Default: `<repo>/data`. Override with {@link WAYSTONE_DATA_HOME_ENV}.
 */
export function resolveWaystoneDataHome(): string {
  const env = process.env.WAYSTONE_DATA_HOME?.trim();
  if (env) return path.resolve(env);
  return path.join(resolveShapesRepoRoot(), 'data');
}

/** Shared raw ingest — `data/ingest/census`, `data/ingest/nielsen`, … */
export function ingestPath(...segments: string[]): string {
  const legacy = process.env.GEO_PIPELINE_INGEST_ROOT?.trim() ?? process.env.WAYSTONE_INGEST_ROOT?.trim();
  if (legacy) {
    const root = path.resolve(legacy);
    return segments.length === 0 ? root : path.join(root, ...segments);
  }
  return path.join(resolveWaystoneDataHome(), 'ingest', ...segments);
}

/** Canonical publish-root override. */
export const WAYSTONE_SHAPES_PUBLISH_ROOT_ENV_KEYS = ['WAYSTONE_SHAPES_PUBLISH_ROOT'] as const;

function firstProcessEnv(keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const value = process.env[key]?.trim();
    if (value) return value;
  }
  return undefined;
}

/** CDN publish tree — default `<repo>/data/publish`. */
export function shapesPublishPath(): string {
  const env = firstProcessEnv(WAYSTONE_SHAPES_PUBLISH_ROOT_ENV_KEYS);
  if (env) return path.resolve(env);
  return path.join(resolveWaystoneDataHome(), 'publish');
}

/** Compile targets (`data/compile/us-crosswalk`, …). */
export function shapesCompilePath(...segments: string[]): string {
  const override =
    process.env.SHAPES_COMPILE_ROOT?.trim() ?? process.env.CENSUS_COMPILE_BUILD_DIR?.trim();
  if (override) {
    const root = path.resolve(override);
    return segments.length === 0 ? root : path.join(root, ...segments);
  }
  const legacy = process.env.GEO_PIPELINE_BUILD_ROOT?.trim();
  if (legacy) {
    const root = path.resolve(legacy);
    return segments.length === 0 ? root : path.join(root, ...segments);
  }
  return path.join(resolveWaystoneDataHome(), 'compile', ...segments);
}

/** waystone-feeds locker compile inputs under `data/feeds/compile`. */
export function feedsCompilePath(...segments: string[]): string {
  const override =
    process.env.FEEDS_COMPILE_ROOT?.trim() ??
    process.env.CENSUS_COMPILE_BUILD_DIR?.trim();
  if (override) {
    const root = path.resolve(override);
    return segments.length === 0 ? root : path.join(root, ...segments);
  }
  const legacy =
    process.env.WAYSTONE_FEEDS_BUILD_ROOT?.trim() ??
    process.env.FEEDS_BUILD_ROOT?.trim() ??
    process.env.GEO_PIPELINE_BUILD_ROOT?.trim();
  if (legacy) {
    const root = path.resolve(legacy);
    return segments.length === 0 ? root : path.join(root, ...segments);
  }
  return path.join(resolveWaystoneDataHome(), 'feeds', 'compile', ...segments);
}

/** waystone-feeds pack manifest under `data/feeds/pack`. */
export function feedsPackPath(...segments: string[]): string {
  const override = process.env.WAYSTONE_FEEDS_BUILD_ROOT?.trim() ?? process.env.FEEDS_BUILD_ROOT?.trim();
  if (override) {
    const root = path.resolve(override);
    return segments.length === 0 ? root : path.join(root, ...segments);
  }
  return path.join(resolveWaystoneDataHome(), 'feeds', 'pack', ...segments);
}
