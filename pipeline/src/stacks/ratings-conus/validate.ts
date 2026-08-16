import * as fs from 'fs';
import * as path from 'path';
import { RATINGS_BUILD } from '../../repo-paths.js';
import { stepLog } from '../../pipeline/log.js';

export function validateRatingsConus(): void {
  const log = stepLog('validate', 'ratings-conus');
  const catalogPath = path.join(RATINGS_BUILD, 'catalog.json');
  if (!fs.existsSync(catalogPath)) {
    throw new Error(`Missing ${catalogPath} — run: yarn build ratings-conus`);
  }
  log.file('catalog', catalogPath);
  log.done('ratings-conus valid');
}
