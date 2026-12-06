import {
  readRuntimeEnv,
  resolveWaystoneShapesJwtFromEnv,
  type WaystoneShapesRuntimeEnv,
} from './waystone-shapes-env.js';

/** Optional pre-set bearer token — public CDN does not require auth. */
export function isShapesCdnAuthConfigured(
  env: WaystoneShapesRuntimeEnv = readRuntimeEnv(),
): boolean {
  return Boolean(resolveWaystoneShapesJwtFromEnv(env));
}

/** Returns a pre-configured bearer token when set; no minting. */
export async function ensureShapesCdnJwt(
  env: WaystoneShapesRuntimeEnv = readRuntimeEnv(),
): Promise<string | undefined> {
  return resolveWaystoneShapesJwtFromEnv(env);
}
