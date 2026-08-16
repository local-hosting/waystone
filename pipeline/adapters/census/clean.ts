/**
 * Census adapter clean — data/, staging/ (TIGER), compile/build/, deliver/build/.
 * Keeps deliver/vercel.json and .vercel project config.
 */

import type { AdapterCleanTarget, AdapterPhaseContext } from '../../src/types/adapter-lifecycle.js';
import { cleanAdapterWorkspace } from '../../src/adapters/workspace-fs.js';
import { stepLog } from '../../src/pipeline/log.js';
import { censusAdapterPaths } from './paths.js';

/** Gitignored dirs owned by the census adapter. */
export const CENSUS_CLEAN_TARGETS: readonly AdapterCleanTarget[] = [
  'data',
  'staging',
  'compile',
  'deliver',
];

export function resolveCensusCleanTargets(ctx: AdapterPhaseContext): AdapterCleanTarget[] {
  if (ctx.clean && ctx.clean !== 'all') return [...ctx.clean];
  return [...CENSUS_CLEAN_TARGETS];
}

export function cleanCensus(ctx: AdapterPhaseContext = {}): void {
  const log = stepLog('clean', 'census', {
    purpose: 'Remove data/, staging/tiger/, compile/build/, deliver/build/.',
  });

  const removed = cleanAdapterWorkspace(censusAdapterPaths, {
    ...ctx,
    clean: resolveCensusCleanTargets(ctx),
  });

  if (removed.length === 0) {
    log.line('nothing to remove');
  } else {
    for (const line of removed) log.line(line);
  }

  log.done('census clean');
}
