import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { exportCensusPlaces } from '../../../layers/city/export-census-places.js';
import {
  globeCountryRelPath,
  globePlaceShapeUrl,
  globeStateCityCatalogUrl,
} from '../../../../app/paths-node.js';

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('exportCensusPlaces', () => {
  it('writes city shards under /country/us/state/{st}/city/{slug}', () => {
    const placesSrc = fs.mkdtempSync(path.join(os.tmpdir(), 'places-src-'));
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cdn-dest-'));
    tempDirs.push(placesSrc, destRoot);

    const stateDir = path.join(placesSrc, 'tx');
    fs.mkdirSync(stateDir, { recursive: true });
    fs.writeFileSync(
      path.join(stateDir, 'all.json'),
      JSON.stringify({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [-97.8, 30.2],
                  [-97.7, 30.2],
                  [-97.7, 30.3],
                  [-97.8, 30.3],
                  [-97.8, 30.2],
                ],
                [
                  [-97.75, 30.24],
                  [-97.74, 30.24],
                  [-97.74, 30.25],
                  [-97.75, 30.25],
                  [-97.75, 30.24],
                ],
              ],
            },
            properties: {
              name: 'Austin',
              geoid: '4805000',
              placefp: '05000',
              state: 'tx',
            },
          },
        ],
      })
    );

    const result = exportCensusPlaces({ placesSrc, destRoot });
    expect(result.totalPlaces).toBe(1);
    expect(result.shardCount).toBe(1);
    expect(result.stateCatalogs[0]?.state).toBe('tx');
    expect(globePlaceShapeUrl('tx', 'austin')).toBe('/country/us/state/tx/city/austin');
    expect(globeStateCityCatalogUrl('tx')).toBe('/country/us/state/tx/city/index.json');

    const shardPath = path.join(destRoot, globeCountryRelPath('us', 'state', 'tx', 'city', 'austin'));
    const catalogPath = path.join(
      destRoot,
      globeCountryRelPath('us', 'state', 'tx', 'city', 'index.json')
    );
    const bulkPath = path.join(destRoot, globeCountryRelPath('us', 'state', 'tx', 'cities'));

    expect(fs.existsSync(shardPath)).toBe(true);
    expect(fs.existsSync(catalogPath)).toBe(true);
    const legacyCatalogPath = path.join(
      destRoot,
      globeCountryRelPath('us', 'state', 'tx', 'cities-index.json')
    );
    expect(fs.existsSync(legacyCatalogPath)).toBe(true);
    expect(fs.existsSync(bulkPath)).toBe(false);

    const shard = JSON.parse(fs.readFileSync(shardPath, 'utf8')) as {
      geometry: { type: string; coordinates: unknown[] };
    };
    expect(shard.geometry.type).toBe('Polygon');
    expect(shard.geometry.coordinates).toHaveLength(1);

    const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as {
      version: number;
      count: number;
      entries: Array<{ slug: string; url: string; bbox: number[] }>;
    };
    expect(catalog.version).toBe(2);
    expect(catalog.count).toBe(1);
    expect(catalog.entries[0]?.slug).toBe('austin');
    expect(catalog.entries[0]?.url).toBe('/country/us/state/tx/city/austin');
    expect(catalog.entries[0]?.bbox).toHaveLength(4);
  });

  it('writes bulk cities file when writeBulk is true', () => {
    const placesSrc = fs.mkdtempSync(path.join(os.tmpdir(), 'places-src-'));
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cdn-dest-'));
    tempDirs.push(placesSrc, destRoot);

    const stateDir = path.join(placesSrc, 'tx');
    fs.mkdirSync(stateDir, { recursive: true });
    fs.writeFileSync(
      path.join(stateDir, 'all.json'),
      JSON.stringify({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [-97.8, 30.2],
                  [-97.7, 30.2],
                  [-97.7, 30.3],
                  [-97.8, 30.3],
                  [-97.8, 30.2],
                ],
              ],
            },
            properties: {
              name: 'Austin',
              geoid: '4805000',
              placefp: '05000',
              state: 'tx',
            },
          },
        ],
      })
    );

    exportCensusPlaces({ placesSrc, destRoot, writeBulk: true });
    const bulkPath = path.join(destRoot, globeCountryRelPath('us', 'state', 'tx', 'cities'));
    expect(fs.existsSync(bulkPath)).toBe(true);
  });
});
