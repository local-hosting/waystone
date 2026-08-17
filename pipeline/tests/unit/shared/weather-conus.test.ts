import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { WEATHER_BUILD } from '../../../src/repo-paths.js';

function hasWeatherConusBuild(): boolean {
  return fs.existsSync(path.join(WEATHER_BUILD, 'catalog.json'));
}

describe('weather-conus build', () => {
  it.skipIf(!hasWeatherConusBuild())('writes catalog and regional shards from county normals', () => {
    const catalogPath = path.join(WEATHER_BUILD, 'catalog.json');
    expect(fs.existsSync(catalogPath)).toBe(true);
    const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
    expect(catalog.packageId).toBe('weather-conus');
    expect(catalog.vintage).toBe('weather-normals');
    expect(catalog.featureCount).toBe(438);
    expect(catalog.regionCount).toBeGreaterThan(0);

    const regionsDir = path.join(WEATHER_BUILD, 'regions');
    for (const regionId of catalog.regionIds) {
      const shardPath = path.join(regionsDir, `${regionId}.json`);
      expect(fs.existsSync(shardPath)).toBe(true);
      const shard = JSON.parse(fs.readFileSync(shardPath, 'utf8'));
      expect(shard.type).toBe('FeatureCollection');
      expect(shard.regionId).toBe(regionId);
      expect(shard.features.length).toBeGreaterThan(0);
      expect(shard.features[0].properties.avgHighF).toBeTypeOf('number');
    }
  });
});
