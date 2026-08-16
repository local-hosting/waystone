import * as fs from 'fs';
import { enrichmentAdapterPaths } from '../../../adapters/enrichment/paths.js';
import { stepLog } from '../../pipeline/log.js';

export function extractRatingsConus(): void {
  const log = stepLog('extract', 'ratings-conus');
  const dataRoot = enrichmentAdapterPaths.data;
  if (!fs.existsSync(dataRoot)) {
    throw new Error(`Missing enrichment data at ${dataRoot} — run: yarn ingest enrichment --fetch -- --google-ratings --place-id …`);
  }
  log.file('enrichment data', dataRoot);
  log.done('ratings source verified', 'yarn build ratings-conus');
}
