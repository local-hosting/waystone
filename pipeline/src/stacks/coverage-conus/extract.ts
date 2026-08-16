/**
 * Verify FCC ingest artifacts before coverage shard.
 */

import * as fs from 'fs';
import * as path from 'path';
import { fccAdapterPaths } from '../../../adapters/fcc/paths.js';
import { stepLog } from '../../pipeline/log.js';

export function extractCoverageConus(): void {
  const log = stepLog('extract', 'coverage-conus', {
    purpose: 'Verify FCC by-zip JSON before DMA rollup',
  });
  const households = path.join(fccAdapterPaths.fixed, 'by-zip', 'households.json');
  if (!fs.existsSync(households)) {
    throw new Error(`Missing ${households} — run: yarn ingest fcc --fetch`);
  }
  log.file('households', households);
  log.done('fcc inputs verified', 'yarn build coverage');
}
