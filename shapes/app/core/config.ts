import { isWaystoneShapesConfiguredFromEnv, resolveWaystoneShapesBaseUrlFromEnv } from './waystone-shapes-env.js';
import type { GlobeRuntimeEnv } from './waystone-shapes-env.js';
import { readRuntimeEnv } from './waystone-shapes-env.js';

/**
 * Geo boundary CDN base (county/DMA/zip shapes — not basemap tiles).
 * Returns empty string when unset so callers skip boundary layers.
 */
export function resolveShapesCdnBaseUrl(baseUrl?: string): string {
  return resolveWaystoneShapesBaseUrlFromEnv(readRuntimeEnv(), baseUrl);
}

/** Alias — geo shape CDN, optional. */
export const resolveGeoCdnBaseUrl = resolveShapesCdnBaseUrl;

export function isGeoCdnConfigured(baseUrl?: string): boolean {
  return isWaystoneShapesConfiguredFromEnv(readRuntimeEnv(), baseUrl);
}

export const isShapesCdnConfigured = isGeoCdnConfigured;

/** Resolve geo CDN base from an explicit env snapshot (tests). */
export function resolveShapesCdnBaseUrlFromEnvSnapshot(env: GlobeRuntimeEnv, baseUrl?: string): string {
  return resolveWaystoneShapesBaseUrlFromEnv(env, baseUrl);
}
