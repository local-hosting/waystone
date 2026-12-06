import type { DebugLogger } from './logger';
import { createWaystoneLogger } from './logger';

const DEFAULT_FLAG = '__WAYSTONE_DEBUG__';
const byScope = new Map<string, DebugLogger>();

/** Cached scoped debug surface for waystone packages (`gk-<scope>` via @local-hosting/logger). */
export function waystoneDebug(scope: string, windowFlag: string = DEFAULT_FLAG): DebugLogger {
  const normalized = scope.replace(/^gk-/, '').trim();
  const key = `${windowFlag}:${normalized}`;
  const cached = byScope.get(key);
  if (cached) return cached;
  const { debug } = createWaystoneLogger(normalized, { windowFlag });
  byScope.set(key, debug);
  return debug;
}