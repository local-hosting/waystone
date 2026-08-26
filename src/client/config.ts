import { isFwShapesConfiguredFromEnv, resolveFwShapesBaseUrlFromEnv } from './fw-shapes-env.js';
import type { GlobeRuntimeEnv } from './fw-shapes-env.js';
import { readRuntimeEnv } from './fw-shapes-env.js';

/**
 * Geo boundary CDN base (county/DMA/zip shapes — not basemap tiles).
 * Returns empty string when unset so callers skip boundary layers.
 */
export function resolveShapesCdnBaseUrl(baseUrl?: string): string {
  return resolveFwShapesBaseUrlFromEnv(readRuntimeEnv(), baseUrl);
}

/** Alias — geo shape CDN, optional. */
export const resolveGeoCdnBaseUrl = resolveShapesCdnBaseUrl;

export function isGeoCdnConfigured(baseUrl?: string): boolean {
  return isFwShapesConfiguredFromEnv(readRuntimeEnv(), baseUrl);
}

export const isShapesCdnConfigured = isGeoCdnConfigured;

/** Resolve geo CDN base from an explicit env snapshot (tests). */
export function resolveShapesCdnBaseUrlFromEnvSnapshot(env: GlobeRuntimeEnv, baseUrl?: string): string {
  return resolveFwShapesBaseUrlFromEnv(env, baseUrl);
}
