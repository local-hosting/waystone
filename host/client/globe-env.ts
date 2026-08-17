/** Globe static host base URL from runtime env (browser + Node). */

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
  let viteEnv: GlobeRuntimeEnv | undefined;
  try {
    viteEnv = (import.meta as { env?: GlobeRuntimeEnv }).env;
  } catch {
    viteEnv = undefined;
  }

  const nodeEnv =
    typeof process !== 'undefined' && process.env
      ? (process.env as GlobeRuntimeEnv)
      : undefined;

  // Vite FW_* / TR_* keys live on import.meta.env; process shim must not shadow them.
  if (viteEnv && nodeEnv) {
    return { ...nodeEnv, ...viteEnv };
  }
  return viteEnv ?? nodeEnv ?? {};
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

export function resolveGlobeJwtFromEnv(env: GlobeRuntimeEnv = readRuntimeEnv()): string | undefined {
  return firstEnv(env, JWT_KEYS);
}

export function resolveGlobeJwtSecretFromEnv(env: GlobeRuntimeEnv = readRuntimeEnv()): string | undefined {
  return firstEnv(env, JWT_SECRET_KEYS);
}

export function resolveCdnTokenSubFromEnv(env: GlobeRuntimeEnv = readRuntimeEnv()): string {
  return firstEnv(env, TOKEN_SUB_KEYS) ?? 'fieldwise';
}

export function formatGlobeAuthHeader(token: string): string {
  return token.startsWith('Bearer ') ? token : `Bearer ${token}`;
}

export function globeAuthHeaderFromEnv(env: GlobeRuntimeEnv = readRuntimeEnv()): string | undefined {
  const token = resolveGlobeJwtFromEnv(env);
  if (!token) return undefined;
  return formatGlobeAuthHeader(token);
}

export function isGlobeJwtConfigured(env: GlobeRuntimeEnv = readRuntimeEnv()): boolean {
  return Boolean(resolveGlobeJwtFromEnv(env));
}

export const GEO_CDN_URL_KEYS = URL_KEYS;
export const GEO_CDN_JWT_KEYS = JWT_KEYS;
export const GEO_CDN_JWT_SECRET_KEYS = JWT_SECRET_KEYS;
