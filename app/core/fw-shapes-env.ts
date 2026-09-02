/** FW shapes CDN base URL from runtime env (browser + Node). */

export type FwShapesRuntimeEnv = Record<string, string | undefined>;

const URL_KEYS = ['FW_SHAPES_CDN_URL', 'VITE_FW_SHAPES_CDN_URL'] as const;
const JWT_KEYS = ['FW_SHAPES_JWT', 'VITE_FW_SHAPES_JWT'] as const;
const JWT_SECRET_KEYS = ['FW_SHAPES_JWT_SECRET'] as const;
const TOKEN_SUB_KEYS = ['CDN_TOKEN_SUB', 'FW_CDN_TOKEN_SUB'] as const;
const PUBLISH_ROOT_KEYS = ['FW_SHAPES_PUBLISH_ROOT', 'VITE_FW_SHAPES_PUBLISH_ROOT'] as const;

export const FW_SHAPES_DEFAULT_ORIGIN = 'https://mapto.link';
export const FW_SHAPES_DEV_PREFIX = '/__fw-shapes';

function readRuntimeEnv(): FwShapesRuntimeEnv {
  let viteEnv: FwShapesRuntimeEnv | undefined;
  try {
    viteEnv = (import.meta as { env?: FwShapesRuntimeEnv }).env;
  } catch {
    viteEnv = undefined;
  }
  const nodeEnv =
    typeof process !== 'undefined' && process.env
      ? (process.env as FwShapesRuntimeEnv)
      : undefined;
  if (viteEnv && nodeEnv) return { ...nodeEnv, ...viteEnv };
  return viteEnv ?? nodeEnv ?? {};
}

function firstEnv(env: FwShapesRuntimeEnv, keys: readonly string[]): string | undefined {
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

export function resolveFwShapesBaseUrlFromEnv(
  env: FwShapesRuntimeEnv = readRuntimeEnv(),
  baseUrl?: string,
): string {
  const fromArg = baseUrl?.trim();
  if (fromArg !== undefined) return stripTrailingSlash(fromArg);
  const fromEnv = firstEnv(env, URL_KEYS);
  if (fromEnv !== undefined) return stripTrailingSlash(fromEnv);
  return '';
}

export function isFwShapesConfiguredFromEnv(
  env: FwShapesRuntimeEnv = readRuntimeEnv(),
  baseUrl?: string,
): boolean {
  return resolveFwShapesBaseUrlFromEnv(env, baseUrl).length > 0;
}

export function resolveFwShapesJwtFromEnv(env: FwShapesRuntimeEnv = readRuntimeEnv()): string | undefined {
  return firstEnv(env, JWT_KEYS);
}

export function resolveFwShapesJwtSecretFromEnv(
  env: FwShapesRuntimeEnv = readRuntimeEnv(),
): string | undefined {
  return firstEnv(env, JWT_SECRET_KEYS);
}

export function resolveCdnTokenSubFromEnv(env: FwShapesRuntimeEnv = readRuntimeEnv()): string {
  return firstEnv(env, TOKEN_SUB_KEYS) ?? 'fieldwise';
}

export function formatFwShapesAuthHeader(token: string): string {
  return token.startsWith('Bearer ') ? token : `Bearer ${token}`;
}

export function fwShapesAuthHeaderFromEnv(env: FwShapesRuntimeEnv = readRuntimeEnv()): string | undefined {
  const token = resolveFwShapesJwtFromEnv(env);
  if (!token) return undefined;
  return formatFwShapesAuthHeader(token);
}

export function isFwShapesJwtConfigured(env: FwShapesRuntimeEnv = readRuntimeEnv()): boolean {
  return Boolean(resolveFwShapesJwtFromEnv(env));
}

export const FW_SHAPES_CDN_URL_KEYS = URL_KEYS;
export const FW_SHAPES_JWT_KEYS = JWT_KEYS;
export const FW_SHAPES_JWT_SECRET_KEYS = JWT_SECRET_KEYS;
export const FW_SHAPES_PUBLISH_ROOT_ENV_KEYS = PUBLISH_ROOT_KEYS;

export const resolveGeoCdnBaseUrlFromEnv = resolveFwShapesBaseUrlFromEnv;
export const isGeoCdnConfiguredFromEnv = isFwShapesConfiguredFromEnv;
export type GlobeRuntimeEnv = FwShapesRuntimeEnv;

export const resolveGlobeJwtFromEnv = resolveFwShapesJwtFromEnv;
export const resolveGlobeJwtSecretFromEnv = resolveFwShapesJwtSecretFromEnv;
export const formatGlobeAuthHeader = formatFwShapesAuthHeader;
export const globeAuthHeaderFromEnv = fwShapesAuthHeaderFromEnv;
export const isGlobeJwtConfigured = isFwShapesJwtConfigured;
export const GEO_CDN_URL_KEYS = URL_KEYS;
export const GEO_CDN_JWT_KEYS = JWT_KEYS;
export const GEO_CDN_JWT_SECRET_KEYS = JWT_SECRET_KEYS;
