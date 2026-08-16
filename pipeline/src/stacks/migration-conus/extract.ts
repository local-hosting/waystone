/**
 * Verify county migration heatmap source before shard.
 */

import * as fs from 'fs';
import * as path from 'path';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { stepLog } from '../../pipeline/log.js';

export function extractMigrationConus(): void {
  const log = stepLog('extract', 'migration-conus', {
    purpose: 'County migration heatmap (Census B07003) → regional locker shards.',
  });
  const src = path.join(censusAdapterPaths.counties, 'migration.json');
  if (!fs.existsSync(src)) {
    throw new Error(
      `extract migration-conus: missing ${src} — run census county migration build`
    );
  }
  log.file('migration', src);
  log.done('migration source verified', 'yarn build migration');
}
