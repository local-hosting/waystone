/**
 * Extract demographics-conus — verify flat ZIP demographics exist.
 */

import * as fs from 'fs';
import { countCensusZipRows, loadCensusZipDemographics } from '../../census/load-zip-demographics.js';
import { CENSUS_ZIPS_PATH } from '../../repo-paths.js';
import { formatBytes, stepLog } from '../../pipeline/log.js';

export function extractDemographicsConus(): void {
  const log = stepLog('extract', 'demographics-conus', {
    purpose: 'Flat ZIP demographics — shard assigns rows to H3 r5 cells.',
  });

  const zipCount = countCensusZipRows();
  if (zipCount === 0) {
    throw new Error(
      `extract demographics-conus: missing ZIP rows — run: yarn ingest census --fetch -- --zips`
    );
  }

  let totalBytes = 0;
  if (fs.existsSync(CENSUS_ZIPS_PATH)) {
    totalBytes = fs.statSync(CENSUS_ZIPS_PATH).size;
  }

  const rows = loadCensusZipDemographics();
  log.file('zips', CENSUS_ZIPS_PATH, `${zipCount} rows · ${formatBytes(totalBytes)}`);
  log.stat('sample keys', Object.keys(rows).slice(0, 3).join(', ') || '(none)');
  log.done('inputs verified', 'shard → H3 cells');
}
