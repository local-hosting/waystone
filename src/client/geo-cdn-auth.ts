import {
  readRuntimeEnv,
  resolveFwShapesJwtFromEnv,
  type FwShapesRuntimeEnv,
} from './fw-shapes-env.js';

/** Optional pre-set bearer token — public CDN does not require auth. */
export function isShapesCdnAuthConfigured(
  env: FwShapesRuntimeEnv = readRuntimeEnv(),
): boolean {
  return Boolean(resolveFwShapesJwtFromEnv(env));
}

/** Returns a pre-configured bearer token when set; no minting. */
export async function ensureShapesCdnJwt(
  env: FwShapesRuntimeEnv = readRuntimeEnv(),
): Promise<string | undefined> {
  return resolveFwShapesJwtFromEnv(env);
}
