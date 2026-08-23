import * as os from 'os';
import * as path from 'path';

export const FIELDWISE_DATA_HOME_ENV = 'FIELDWISE_DATA_HOME';

/** Default `~/.fieldwise`; override with {@link FIELDWISE_DATA_HOME_ENV}. */
export function resolveFieldwiseDataHome(): string {
  const env = process.env.FIELDWISE_DATA_HOME?.trim();
  if (env) return path.resolve(env);
  return path.join(os.homedir(), '.fieldwise');
}

/** Shared raw ingest — `ingest/census`, `ingest/nielsen`, … */
export function ingestPath(...segments: string[]): string {
  const legacy = process.env.GEO_PIPELINE_INGEST_ROOT?.trim() ?? process.env.DOPPLER_INGEST_ROOT?.trim();
  if (legacy) {
    const root = path.resolve(legacy);
    return segments.length === 0 ? root : path.join(root, ...segments);
  }
  return path.join(resolveFieldwiseDataHome(), 'ingest', ...segments);
}

/** Canonical publish-root override. Legacy keys are read-only fallbacks. */
export const FW_SHAPES_PUBLISH_ROOT_ENV_KEYS = ['FW_SHAPES_PUBLISH_ROOT'] as const;

function firstProcessEnv(keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const value = process.env[key]?.trim();
    if (value) return value;
  }
  return undefined;
}

/** FW shapes publish tree (`shapes/publish`) — local staging before mapto.link deploy. */
export function shapesPublishPath(): string {
  const env = firstProcessEnv(FW_SHAPES_PUBLISH_ROOT_ENV_KEYS);
  if (env) return path.resolve(env);
  return path.join(resolveFieldwiseDataHome(), 'shapes', 'publish');
}


/** fieldwise-shapes compile targets (`shapes/compile/us-geo-index`, …). */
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
  return path.join(resolveFieldwiseDataHome(), 'shapes', 'compile', ...segments);
}

/** fieldwise-feeds locker compile (`feeds/compile/demographics-conus`, …). */
export function feedsCompilePath(...segments: string[]): string {
  const override =
    process.env.FEEDS_COMPILE_ROOT?.trim() ??
    process.env.CENSUS_COMPILE_BUILD_DIR?.trim();
  if (override) {
    const root = path.resolve(override);
    return segments.length === 0 ? root : path.join(root, ...segments);
  }
  const legacy =
    process.env.FIELDWISE_FEEDS_BUILD_ROOT?.trim() ??
    process.env.FEEDS_BUILD_ROOT?.trim() ??
    process.env.GEO_PIPELINE_BUILD_ROOT?.trim();
  if (legacy) {
    const root = path.resolve(legacy);
    return segments.length === 0 ? root : path.join(root, ...segments);
  }
  return path.join(resolveFieldwiseDataHome(), 'feeds', 'compile', ...segments);
}

/** fieldwise-feeds pack manifest (`feeds/pack`). */
export function feedsPackPath(...segments: string[]): string {
  const override = process.env.FIELDWISE_FEEDS_BUILD_ROOT?.trim() ?? process.env.FEEDS_BUILD_ROOT?.trim();
  if (override) {
    const root = path.resolve(override);
    return segments.length === 0 ? root : path.join(root, ...segments);
  }
  return path.join(resolveFieldwiseDataHome(), 'feeds', 'pack', ...segments);
}
