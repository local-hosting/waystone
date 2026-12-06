import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import dotenv from 'dotenv';
import type { WaystoneEnv } from './types/env';
import { applyWaystoneEnvAliases } from './aliases';

function mergeDotenvFile(env: WaystoneEnv, dotenvPath: string): void {
  if (!existsSync(dotenvPath)) return;
  const parsed = dotenv.parse(readFileSync(dotenvPath));
  for (const [key, value] of Object.entries(parsed)) {
    if (!env[key]?.trim()) {
      env[key] = value;
    }
  }
}

/**
 * Load waystone + monorepo dotenv files, apply legacy key aliases, and apply MCP defaults.
 * Cursor-injected process.env wins over dotenv when both are set.
 */
export function loadWaystoneProcessEnv(
  waystoneRoot: string,
  baseEnv: WaystoneEnv = process.env
): WaystoneEnv {
  const env = { ...baseEnv };
  const monorepoRoot = join(waystoneRoot, '..', '..');

  mergeDotenvFile(env, join(waystoneRoot, '.env'));
  mergeDotenvFile(env, join(monorepoRoot, '.env'));

  const normalized = applyWaystoneEnvAliases(env);
  for (const [key, value] of Object.entries(normalized)) {
    if (value !== undefined) {
      env[key] = value;
    }
  }

  return env;
}

export function applyLoadedEnvToProcess(env: WaystoneEnv): void {
  for (const [key, value] of Object.entries(env)) {
    if (value !== undefined) {
      process.env[key] = value;
    }
  }
}

export function bootstrapWaystoneMcpEnv(waystoneRoot: string): WaystoneEnv {
  const loaded = loadWaystoneProcessEnv(waystoneRoot);
  applyLoadedEnvToProcess(loaded);
  return loaded;
}
