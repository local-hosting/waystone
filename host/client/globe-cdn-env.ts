/** Globe static CDN base URL from runtime env (browser + Node). */

export type GlobeRuntimeEnv = Record<string, string | undefined>;

const URL_KEYS = [
  'GEOKIT_GEO_CDN_URL',
  'GEOKIT_GLOBE_CDN_URL',
  'FW_GLOBE_CDN_URL',
  'GLOBE_CDN_URL',
  'VITE_FW_GLOBE_CDN_URL',
  'VITE_GLOBE_CDN_URL',
  'GLOBE_STATIC_URL',
  'VITE_GLOBE_STATIC_URL',
] as const;

const JWT_KEYS = [
  'GEOKIT_GEO_CDN_JWT',
  'FW_GLOBE_CDN_JWT',
  'GLOBE_CDN_JWT',
  'VITE_GLOBE_CDN_JWT',
] as const;
const JWT_SECRET_KEYS = [
  'GLOBE_CDN_JWT_SECRET',
  'FW_GLOBE_CDN_JWT_SECRET',
  'GEOKIT_GEO_CDN_JWT_SECRET',
] as const;
const TOKEN_SUB_KEYS = ['CDN_TOKEN_SUB', 'FW_CDN_TOKEN_SUB'] as const;

function readRuntimeEnv(): GlobeRuntimeEnv {
  if (typeof process !== 'undefined' && process.env) {
    return process.env as GlobeRuntimeEnv;
  }
  try {
    return (import.meta as { env?: GlobeRuntimeEnv }).env ?? {};
  } catch {
    return {};
  }
}

function firstEnv(env: GlobeRuntimeEnv, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const v = env[key]?.trim();
    if (v) return v;
  }
  return undefined;
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

export { readRuntimeEnv, firstEnv, stripTrailingSlash };

export function resolveGeoCdnBaseUrlFromEnv(
  env: GlobeRuntimeEnv = readRuntimeEnv(),
  baseUrl?: string,
): string {
  const fromArg = baseUrl?.trim();
  if (fromArg !== undefined) return stripTrailingSlash(fromArg);
  const fromEnv = firstEnv(env, URL_KEYS);
  if (fromEnv !== undefined) return stripTrailingSlash(fromEnv);
  return '';
}

export function isGeoCdnConfiguredFromEnv(
  env: GlobeRuntimeEnv = readRuntimeEnv(),
  baseUrl?: string,
): boolean {
  return resolveGeoCdnBaseUrlFromEnv(env, baseUrl).length > 0;
}

export function resolveGlobeCdnJwtFromEnv(env: GlobeRuntimeEnv = readRuntimeEnv()): string | undefined {
  return firstEnv(env, JWT_KEYS);
}

export function resolveGlobeCdnJwtSecretFromEnv(env: GlobeRuntimeEnv = readRuntimeEnv()): string | undefined {
  return firstEnv(env, JWT_SECRET_KEYS);
}

export function resolveCdnTokenSubFromEnv(env: GlobeRuntimeEnv = readRuntimeEnv()): string {
  return firstEnv(env, TOKEN_SUB_KEYS) ?? 'fieldwise';
}

export function formatGlobeCdnAuthHeader(token: string): string {
  return token.startsWith('Bearer ') ? token : `Bearer ${token}`;
}

export function globeCdnAuthHeaderFromEnv(env: GlobeRuntimeEnv = readRuntimeEnv()): string | undefined {
  const token = resolveGlobeCdnJwtFromEnv(env);
  if (!token) return undefined;
  return formatGlobeCdnAuthHeader(token);
}

export function isGlobeCdnJwtConfigured(env: GlobeRuntimeEnv = readRuntimeEnv()): boolean {
  return Boolean(resolveGlobeCdnJwtFromEnv(env));
}

export const GEO_CDN_URL_KEYS = URL_KEYS;
export const GEO_CDN_JWT_KEYS = JWT_KEYS;
export const GEO_CDN_JWT_SECRET_KEYS = JWT_SECRET_KEYS;
