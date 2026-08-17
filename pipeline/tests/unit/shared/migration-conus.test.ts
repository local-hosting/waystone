import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { MIGRATION_BUILD } from '../../../src/repo-paths.js';

function hasMigrationConusBuild(): boolean {
  return fs.existsSync(path.join(MIGRATION_BUILD, 'catalog.json'));
}

describe('migration-conus build', () => {
  it.skipIf(!hasMigrationConusBuild())('writes catalog and regional shards from census migration.json', () => {
    const catalogPath = path.join(MIGRATION_BUILD, 'catalog.json');
    expect(fs.existsSync(catalogPath)).toBe(true);
    const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
    expect(catalog.packageId).toBe('migration-conus');
    expect(catalog.vintage).toBe('migration-2024');
    expect(catalog.featureCount).toBe(438);
    expect(catalog.regionCount).toBeGreaterThan(0);

    const regionsDir = path.join(MIGRATION_BUILD, 'regions');
    for (const regionId of catalog.regionIds) {
      const shardPath = path.join(regionsDir, `${regionId}.json`);
      expect(fs.existsSync(shardPath)).toBe(true);
      const shard = JSON.parse(fs.readFileSync(shardPath, 'utf8'));
      expect(shard.type).toBe('FeatureCollection');
      expect(shard.regionId).toBe(regionId);
      expect(shard.features.length).toBeGreaterThan(0);
    }
  });
});
