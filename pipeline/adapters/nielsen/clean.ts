/**
 * Nielsen adapter clean — staging/ by default; data/ only with --force.
 * DMA polygons in data/ are committed reference geography.
 */

import type { AdapterCleanTarget, AdapterPhaseContext } from '../../host/types/adapter-lifecycle.js';
import { cleanAdapterWorkspace } from '../../host/adapters/workspace-fs.js';
import { stepLog } from '../../host/pipeline/log.js';
import { nielsenAdapterPaths } from './paths.js';

/** Gitignored dirs owned by the Nielsen adapter. */
export const NIELSEN_CLEAN_TARGETS: readonly AdapterCleanTarget[] = ['data', 'staging', 'deliver'];

export function resolveNielsenCleanTargets(ctx: AdapterPhaseContext): AdapterCleanTarget[] {
  if (ctx.force) {
    if (ctx.clean && ctx.clean !== 'all') return [...ctx.clean];
    return [...NIELSEN_CLEAN_TARGETS];
  }

  if (ctx.clean && ctx.clean !== 'all') return [...ctx.clean];

  return ['staging'];
}

export function cleanNielsen(ctx: AdapterPhaseContext = {}): void {
  const log = stepLog('clean', 'nielsen', {
    purpose: 'Remove staging/; data/ only with --force (committed DMA shapes).',
  });

  if (
    !ctx.force &&
    (ctx.clean === 'all' || ctx.clean === undefined || ctx.clean?.includes('data'))
  ) {
    log.warn('nielsen data/ is committed reference — use --force to remove');
  }

  const targets = resolveNielsenCleanTargets(ctx);
  const removed = cleanAdapterWorkspace(nielsenAdapterPaths, { ...ctx, clean: targets });

  if (removed.length === 0) {
    log.line('nothing to remove');
  } else {
    for (const line of removed) log.line(line);
  }

  log.done('nielsen clean');
}
