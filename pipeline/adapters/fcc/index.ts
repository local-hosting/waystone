/**
 * Ingest fcc — FCC/Census broadband JSON.
 */

import * as fs from 'fs';
import * as path from 'path';
import { fccAdapterPaths } from './paths.js';
import { stepLog } from '../../src/pipeline/log.js';
import { passthroughFlags } from '../../src/ingest/passthrough.js';
import { IngestSourceAdapter } from '../../src/ingest/ingest-adapter.js';
import type { IngestContext } from '../../src/types/ingest-adapter.js';
import type { AdapterPhaseContext } from '../../src/types/adapter-lifecycle.js';
import { cleanFcc } from './clean.js';

export { fccAdapterPaths } from './paths.js';
export { cleanFcc, FCC_CLEAN_TARGETS, resolveFccCleanTargets } from './clean.js';

async function loadCoverage() {
  return import('./coverage/index.js');
}

async function loadFccBroadband() {
  return import('./coverage/fcc-broadband.js');
}

export async function stageFcc(ctx: IngestContext = {}): Promise<void> {
  const log = stepLog('stage', 'fcc', {
    purpose: 'Download FCC block estimates + Census block→ZCTA rel file → staging/fixed',
  });
  log.line('Downloading FCC + Census source files…');
  const { stageFccBroadband } = await loadFccBroadband();
  await stageFccBroadband();
  log.done('fcc stage complete', 'yarn geo adapter build fcc --fetch');
}

export async function ingestFcc(ctx: IngestContext = {}): Promise<void> {
  const log = stepLog(ctx.phase ?? 'ingest', 'fcc', {
    purpose: 'FCC household counts + tract penetration — download (--fetch) or verify JSON.',
  });

  const flags = passthroughFlags(ctx);
  const penetrationOnly = flags.has('--penetration');
  const mobileOnly = flags.has('--mobile');
  const satelliteOnly = flags.has('--satellite');
  const coverage = await loadCoverage();

  if (mobileOnly) {
    log.line('Building mobile tract penetration…');
    await coverage.ingestMobilePenetration();
  } else if (satelliteOnly) {
    log.line('Building satellite tract penetration…');
    await coverage.ingestSatellitePenetration();
  } else if (penetrationOnly) {
    log.line('Building fixed tract penetration…');
    await coverage.ingestFccPenetration();
  } else if (ctx.fetch) {
    log.line('Downloading FCC block estimates + building households JSON…');
    await coverage.ingestCoverageData({ download: true, penetration: true });
  }

  const households = path.join(fccAdapterPaths.fixed, 'by-zip', 'households.json');
  log.file('households', households);
  if (!fs.existsSync(households) && !mobileOnly && !satelliteOnly) {
    throw new Error(`Missing ${households} — run: yarn ingest fcc --fetch`);
  }

  const penetration = path.join(fccAdapterPaths.fixed, 'by-zip', 'penetration.json');
  if (!mobileOnly && !satelliteOnly) {
    log.file('penetration', penetration);
    if (!fs.existsSync(penetration)) {
      log.warn('penetration.json missing — add tract CSV to adapters/fcc/staging/fixed/477-tract/');
    }
  }

  log.file('benchmarks', fccAdapterPaths.providerBenchmarks);

  const action =
    ctx.fetch || penetrationOnly || mobileOnly || satelliteOnly
      ? 'fcc ingest complete'
      : 'fcc inputs verified';
  log.done(action, 'Doppler reports read adapters/fcc/data/ directly');
}

export class FccIngestAdapter extends IngestSourceAdapter {
  readonly id = 'fcc' as const;
  readonly description = 'FCC/BDC broadband JSON';
  readonly paths = fccAdapterPaths;

  run(ctx: IngestContext): Promise<void> {
    return ingestFcc(ctx);
  }

  stage(ctx: AdapterPhaseContext): Promise<void> {
    return stageFcc(ctx);
  }

  clean(ctx: AdapterPhaseContext): void {
    cleanFcc(ctx);
  }
}

export const fccAdapter = new FccIngestAdapter();
