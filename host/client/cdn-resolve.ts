import type { GlobeCdnFetchOptions } from '../client/fetch-options.js';
import {
  globeCdnAuthHeaderFromEnv,
  isGeoCdnConfiguredFromEnv,
  isGlobeCdnJwtConfigured,
  readRuntimeEnv,
  type GlobeRuntimeEnv,
} from '../client/globe-cdn-env.js';

export function resolveGlobeCdnFetchOptions(
  env: GlobeRuntimeEnv = readRuntimeEnv(),
  options?: { cdnBaseUrl?: string }
): GlobeCdnFetchOptions {
  const auth = globeCdnAuthHeaderFromEnv(env);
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
  if (isGlobeCdnJwtConfigured(env)) return undefined;
  return 'GLOBE_CDN_URL is set but no globe CDN JWT — set GLOBE_CDN_JWT_SECRET when auth is required.';
}
