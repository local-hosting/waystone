import type { ShapesCdnFetchOptions } from '../client/fetch-options.js';
import {
  globeAuthHeaderFromEnv,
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

export function geoCdnStartupNote(): string | undefined {
  return undefined;
}
