/**
 * Ingest nielsen — committed DMA market polygons (verify only).
 */

import * as fs from 'fs';
import { nielsenAdapterPaths } from './paths.js';
import { stepLog } from '../../host/pipeline/log.js';
import { IngestSourceAdapter } from '../../host/ingest/ingest-adapter.js';
import type { IngestContext } from '../../host/types/ingest-adapter.js';
import type { AdapterPhaseContext } from '../../host/types/adapter-lifecycle.js';
import { cleanNielsen } from './clean.js';
import { exportNielsen } from './export.js';

function countJsonFiles(dir: string): number {
  if (!fs.existsSync(dir)) return 0;
  return fs.readdirSync(dir).filter((name) => name.endsWith('.json') && name !== 'index.json').length;
}

export { nielsenAdapterPaths } from './paths.js';
export { cleanNielsen, NIELSEN_CLEAN_TARGETS, resolveNielsenCleanTargets } from './clean.js';
export { exportNielsen, exportNielsenDma } from './export.js';
export { rebuildNielsenDmaFromCounties } from './rebuild-dma.js';

export async function ingestNielsen(ctx: IngestContext = {}): Promise<void> {
  const log = stepLog(ctx.phase ?? 'ingest', 'nielsen', {
    purpose: 'DMA boundary polygons — reference geography; sync unit is H3 r5.',
  });

  if (ctx.fetch) {
    log.warn('nielsen has no fetch step — DMA polygons are committed (regenerate via Doppler build)');
  }

  const count = countJsonFiles(nielsenAdapterPaths.data);
  log.dir('dma shapes', nielsenAdapterPaths.data, (name) => name.endsWith('.json'));
  if (count === 0) {
    throw new Error(`ingest nielsen: no JSON in ${nielsenAdapterPaths.data}`);
  }

  log.done(`nielsen verified (${count} files)`, 'yarn geo adapter export nielsen');
}

export class NielsenIngestAdapter extends IngestSourceAdapter {
  readonly id = 'nielsen' as const;
  readonly description = 'Nielsen DMA market polygons';
  readonly paths = nielsenAdapterPaths;

  run(ctx: IngestContext): Promise<void> {
    return ingestNielsen(ctx);
  }

  clean(ctx: AdapterPhaseContext = {}): void {
    cleanNielsen(ctx);
  }

  export(ctx: AdapterPhaseContext = {}): Promise<void> {
    return exportNielsen(ctx);
  }
}

export const nielsenAdapter = new NielsenIngestAdapter();
