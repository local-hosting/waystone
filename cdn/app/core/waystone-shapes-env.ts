/** Waystone shape CDN base URL from runtime env (browser + Node). */

export type WaystoneShapesRuntimeEnv = Record<string, string | undefined>;

const URL_KEYS = ['WAYSTONE_SHAPES_CDN_URL', 'VITE_WAYSTONE_SHAPES_CDN_URL'] as const;
const JWT_KEYS = ['WAYSTONE_SHAPES_JWT', 'VITE_WAYSTONE_SHAPES_JWT'] as const;
const JWT_SECRET_KEYS = ['WAYSTONE_SHAPES_JWT_SECRET'] as const;
const TOKEN_SUB_KEYS = ['CDN_TOKEN_SUB', 'WAYSTONE_CDN_TOKEN_SUB'] as const;
const PUBLISH_ROOT_KEYS = ['WAYSTONE_SHAPES_PUBLISH_ROOT', 'VITE_WAYSTONE_SHAPES_PUBLISH_ROOT'] as const;

export const WAYSTONE_SHAPES_DEFAULT_ORIGIN = '';
export const WAYSTONE_SHAPES_DEV_PREFIX = '/__waystone-shapes';

function readRuntimeEnv(): WaystoneShapesRuntimeEnv {
  let viteEnv: WaystoneShapesRuntimeEnv | undefined;
  try {
    viteEnv = (import.meta as { env?: WaystoneShapesRuntimeEnv }).env;
  } catch {
    viteEnv = undefined;
  }
  const nodeEnv =
    typeof process !== 'undefined' && process.env
      ? (process.env as WaystoneShapesRuntimeEnv)
      : undefined;
  if (viteEnv && nodeEnv) return { ...nodeEnv, ...viteEnv };
  return viteEnv ?? nodeEnv ?? {};
}

function firstEnv(env: WaystoneShapesRuntimeEnv, keys: readonly string[]): string | undefined {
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

export function resolveWaystoneShapesBaseUrlFromEnv(
  env: WaystoneShapesRuntimeEnv = readRuntimeEnv(),
  baseUrl?: string,
): string {
  const fromArg = baseUrl?.trim();
  if (fromArg !== undefined) return stripTrailingSlash(fromArg);
  const fromEnv = firstEnv(env, URL_KEYS);
  if (fromEnv !== undefined) return stripTrailingSlash(fromEnv);
  return '';
}

export function isWaystoneShapesConfiguredFromEnv(
  env: WaystoneShapesRuntimeEnv = readRuntimeEnv(),
  baseUrl?: string,
): boolean {
  return resolveWaystoneShapesBaseUrlFromEnv(env, baseUrl).length > 0;
}

export function resolveWaystoneShapesJwtFromEnv(env: WaystoneShapesRuntimeEnv = readRuntimeEnv()): string | undefined {
  return firstEnv(env, JWT_KEYS);
}

export function resolveWaystoneShapesJwtSecretFromEnv(
  env: WaystoneShapesRuntimeEnv = readRuntimeEnv(),
): string | undefined {
  return firstEnv(env, JWT_SECRET_KEYS);
}

export function resolveCdnTokenSubFromEnv(env: WaystoneShapesRuntimeEnv = readRuntimeEnv()): string {
  return firstEnv(env, TOKEN_SUB_KEYS) ?? 'waystone';
}

export function formatWaystoneShapesAuthHeader(token: string): string {
  return token.startsWith('Bearer ') ? token : `Bearer ${token}`;
}

export function waystoneShapesAuthHeaderFromEnv(env: WaystoneShapesRuntimeEnv = readRuntimeEnv()): string | undefined {
  const token = resolveWaystoneShapesJwtFromEnv(env);
  if (!token) return undefined;
  return formatWaystoneShapesAuthHeader(token);
}

export function isWaystoneShapesJwtConfigured(env: WaystoneShapesRuntimeEnv = readRuntimeEnv()): boolean {
  return Boolean(resolveWaystoneShapesJwtFromEnv(env));
}

export const WAYSTONE_SHAPES_CDN_URL_KEYS = URL_KEYS;
export const WAYSTONE_SHAPES_JWT_KEYS = JWT_KEYS;
export const WAYSTONE_SHAPES_JWT_SECRET_KEYS = JWT_SECRET_KEYS;
export const WAYSTONE_SHAPES_PUBLISH_ROOT_ENV_KEYS = PUBLISH_ROOT_KEYS;

export const resolveGeoCdnBaseUrlFromEnv = resolveWaystoneShapesBaseUrlFromEnv;
export const isGeoCdnConfiguredFromEnv = isWaystoneShapesConfiguredFromEnv;
export type GlobeRuntimeEnv = WaystoneShapesRuntimeEnv;

export const resolveGlobeJwtFromEnv = resolveWaystoneShapesJwtFromEnv;
export const resolveGlobeJwtSecretFromEnv = resolveWaystoneShapesJwtSecretFromEnv;
export const formatGlobeAuthHeader = formatWaystoneShapesAuthHeader;
export const globeAuthHeaderFromEnv = waystoneShapesAuthHeaderFromEnv;
export const isGlobeJwtConfigured = isWaystoneShapesJwtConfigured;
export const GEO_CDN_URL_KEYS = URL_KEYS;
export const GEO_CDN_JWT_KEYS = JWT_KEYS;
export const GEO_CDN_JWT_SECRET_KEYS = JWT_SECRET_KEYS;
