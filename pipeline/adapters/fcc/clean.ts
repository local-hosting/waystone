/**
 * FCC adapter clean — data/ and staging/ (raw CSVs, census-extract, 477-tract).
 */

import type { AdapterCleanTarget, AdapterPhaseContext } from '../../host/types/adapter-lifecycle.js';
import { cleanAdapterWorkspace } from '../../host/adapters/workspace-fs.js';
import { stepLog } from '../../host/pipeline/log.js';
import { fccAdapterPaths } from './paths.js';

/** Gitignored dirs owned by the FCC adapter. */
export const FCC_CLEAN_TARGETS: readonly AdapterCleanTarget[] = ['data', 'staging'];

export function resolveFccCleanTargets(ctx: AdapterPhaseContext): AdapterCleanTarget[] {
  if (ctx.clean && ctx.clean !== 'all') return [...ctx.clean];
  return [...FCC_CLEAN_TARGETS];
}

export function cleanFcc(ctx: AdapterPhaseContext = {}): void {
  const log = stepLog('clean', 'fcc', {
    purpose: 'Remove data/ and staging/ (477-tract, census-extract, downloads).',
  });

  const removed = cleanAdapterWorkspace(fccAdapterPaths, {
    ...ctx,
    clean: resolveFccCleanTargets(ctx),
  });

  if (removed.length === 0) {
    log.line('nothing to remove');
  } else {
    for (const line of removed) log.line(line);
  }

  log.done('fcc clean');
}
