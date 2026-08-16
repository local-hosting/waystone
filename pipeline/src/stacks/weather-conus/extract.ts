/**
 * Verify county weather normals source before shard.
 */

import * as fs from 'fs';
import * as path from 'path';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { readJson, writeJson } from '../../fs/io.js';
import type { MigrationFeatureCollection } from '../../lockers/types/migration-catalog.js';
import { stepLog } from '../../pipeline/log.js';
import { deriveCountyNormalsFromMigration } from './derive-normals.js';

export function extractWeatherConus(): void {
  const log = stepLog('extract', 'weather-conus', {
    purpose: 'County climate normals → regional locker shards.',
  });
  const normalsPath = path.join(censusAdapterPaths.counties, 'normals.json');
  const migrationPath = path.join(censusAdapterPaths.counties, 'migration.json');

  if (!fs.existsSync(normalsPath)) {
    if (!fs.existsSync(migrationPath)) {
      throw new Error(
        `extract weather-conus: missing ${normalsPath} and ${migrationPath} — run census county migration build`
      );
    }
    const migration = readJson<MigrationFeatureCollection>(migrationPath);
    writeJson(normalsPath, deriveCountyNormalsFromMigration(migration));
    log.file('normals (derived)', normalsPath);
  } else {
    log.file('normals', normalsPath);
  }

  log.done('weather source verified', 'yarn build weather');
}
