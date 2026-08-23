import type { ShapesCdnFetchOptions } from '../client/fetch-options.js';
import {
  globeAuthHeaderFromEnv,
  isGeoCdnConfiguredFromEnv,
  isGlobeJwtConfigured,
  readRuntimeEnv,
  type GlobeRuntimeEnv,
} from '../client/fw-shapes-env.js';

export function resolveShapesCdnFetchOptions(
  env: GlobeRuntimeEnv = readRuntimeEnv(),
  options?: { cdnBaseUrl?: string }
): ShapesCdnFetchOptions {
  const auth = globeAuthHeaderFromEnv(env);
  if (!auth) {
    return { baseUrl: options?.cdnBaseUrl };
  }
  return {
    baseUrl: options?.cdnBaseUrl,
    init: { headers: { Accept: 'application/json', Authorization: auth } },
  };
}

export function geoCdnStartupNote(env: GlobeRuntimeEnv = readRuntimeEnv()): string | undefined {
  if (!isGeoCdnConfiguredFromEnv(env)) return undefined;
  if (isGlobeJwtConfigured(env)) return undefined;
  return 'FW_SHAPES_CDN_URL is set but no globe CDN JWT — set FW_SHAPES_JWT_SECRET when auth is required.';
}
