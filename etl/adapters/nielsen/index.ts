/**
 * Nielsen DMA market polygons — dissolve from counties on build --fetch; verify otherwise.
 */

import * as fs from 'fs';
import { nielsenAdapterPaths } from './paths.js';
import { stepLog } from '../../src/pipeline/log.js';
import { IngestSourceAdapter } from '../../src/ingest/ingest-adapter.js';
import type { IngestContext } from '../../src/types/ingest-adapter.js';
import type { AdapterPhaseContext } from '../../src/types/adapter-lifecycle.js';
import { cleanNielsen } from './clean.js';
import { exportNielsen } from './export.js';
import { rebuildNielsenDmaFromCounties } from './rebuild-dma.js';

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

  const count = countJsonFiles(nielsenAdapterPaths.data);
  log.dir('dma shapes', nielsenAdapterPaths.data, (name) => name.endsWith('.json'));
  if (count === 0) {
    throw new Error(`ingest nielsen: no JSON in ${nielsenAdapterPaths.data}`);
  }

  log.done(`nielsen verified (${count} files)`, 'yarn shapes layer build market --scheme dma --fetch');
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

  build(ctx: AdapterPhaseContext = {}): Promise<void> {
    if (ctx.fetch) {
      const log = stepLog('build', 'nielsen', {
        purpose: 'Dissolve DMA polygons from ingested county shapes.',
      });
      const count = rebuildNielsenDmaFromCounties();
      log.done(`rebuilt ${count} DMA shapes from counties`, 'yarn shapes publish');
      return Promise.resolve();
    }
    return ingestNielsen({ phase: 'build' });
  }

  export(ctx: AdapterPhaseContext = {}): Promise<void> {
    return exportNielsen(ctx);
  }
}

export const nielsenAdapter = new NielsenIngestAdapter();
