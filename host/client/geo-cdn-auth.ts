import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { mintShapesCdnIdentityJwt } from '../edge/dma-auth.js';
import {
  readRuntimeEnv,
  resolveCdnTokenSubFromEnv,
  resolveGlobeJwtFromEnv,
  resolveGlobeJwtSecretFromEnv,
  type GlobeRuntimeEnv,
} from '../client/fw-shapes-env.js';

const JWT_KEYS = [
  'GEOKIT_GEO_CDN_JWT',
  'FW_GLOBE_CDN_JWT',
  'FW_SHAPES_JWT',
  'VITE_GLOBE_CDN_JWT',
] as const;
const JWT_SECRET_KEYS = [
  'FW_SHAPES_JWT_SECRET',
  'FW_GLOBE_CDN_JWT_SECRET',
  'GEOKIT_GEO_CDN_JWT_SECRET',
] as const;

const TOKEN_TTL_MS = 12 * 60 * 1000;

let cachedToken: string | undefined;
let cachedAt = 0;
let inflight: Promise<string | undefined> | undefined;

function packageRoot(): string {
  return join(dirname(fileURLToPath(import.meta.url)), '..', '..');
}

function writeJwtToEnv(env: GlobeRuntimeEnv, token: string): void {
  for (const key of JWT_KEYS) {
    env[key] = token;
    if (typeof process !== 'undefined' && process.env) {
      process.env[key] = token;
    }
  }
}

function readSecretFromDotenv(path: string): string | undefined {
  if (!existsSync(path)) return undefined;
  const parsed = dotenv.parse(readFileSync(path));
  for (const key of JWT_SECRET_KEYS) {
    const value = parsed[key]?.trim();
    if (value) return value;
  }
  return undefined;
}

function resolveJwtSecret(env: GlobeRuntimeEnv = readRuntimeEnv()): string | undefined {
  const fromEnv = resolveGlobeJwtSecretFromEnv(env);
  if (fromEnv) return fromEnv;

  const root = packageRoot();
  return (
    readSecretFromDotenv(join(root, '.env')) ?? readSecretFromDotenv(join(root, '..', '..', '.env'))
  );
}

function storeJwt(env: GlobeRuntimeEnv, token: string): void {
  cachedToken = token;
  cachedAt = Date.now();
  writeJwtToEnv(env, token);
}

export function isShapesCdnAuthConfigured(env: GlobeRuntimeEnv = readRuntimeEnv()): boolean {
  return Boolean(resolveGlobeJwtFromEnv(env) || resolveJwtSecret(env));
}

export async function ensureShapesCdnJwt(
  env: GlobeRuntimeEnv = readRuntimeEnv()
): Promise<string | undefined> {
  const configured = resolveGlobeJwtFromEnv(env);
  if (configured) {
    storeJwt(env, configured);
    return configured;
  }

  if (cachedToken && Date.now() - cachedAt < TOKEN_TTL_MS) {
    return cachedToken;
  }

  if (!inflight) {
    inflight = (async () => {
      const secret = resolveJwtSecret(env);
      if (!secret) return undefined;

      const token = await mintShapesCdnIdentityJwt(secret, {
        sub: resolveCdnTokenSubFromEnv(env),
      });
      storeJwt(env, token);
      return token;
    })().finally(() => {
      inflight = undefined;
    });
  }

  return inflight;
}
