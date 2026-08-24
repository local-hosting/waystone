import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { exportCensusPlaces } from '../../../src/export/export-census-places.js';
import { globePlaceShapeUrl } from '../../../../host/paths-node.js';

describe('exportCanadaPlaces', () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    for (const dir of tmpDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('writes per-place shards and catalog under /ca/place/{pr}/{slug}', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-ca-'));
    tmpDirs.push(root);
    const placesSrc = path.join(root, 'places-src');
    const destRoot = path.join(root, 'dest');
    fs.mkdirSync(path.join(placesSrc, 'qc'), { recursive: true });
    fs.writeFileSync(
      path.join(placesSrc, 'qc', 'all.json'),
      JSON.stringify({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: {
              name: 'Montreal',
              geoid: '2466023',
              placefp: '66023',
              province: 'qc',
            },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [-73.9, 45.4],
                  [-73.5, 45.4],
                  [-73.5, 45.7],
                  [-73.9, 45.7],
                  [-73.9, 45.4],
                ],
              ],
            },
          },
        ],
      })
    );

    const result = exportCensusPlaces({ placesSrc, destRoot, country: 'ca' });
    expect(result.totalPlaces).toBe(1);
    expect(globePlaceShapeUrl('qc', 'montreal', 'ca')).toBe('/country/ca/province/qc/city/montreal');

    const shardPath = path.join(destRoot, 'country/ca/province/qc/city/montreal');
    const catalogPath = path.join(destRoot, 'country/ca/province/qc/city/index.json');
    expect(fs.existsSync(shardPath)).toBe(true);
    expect(fs.existsSync(catalogPath)).toBe(true);

    const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as {
      country: string;
      entries: { slug: string; url: string }[];
    };
    expect(catalog.country).toBe('ca');
    expect(catalog.entries[0]?.url).toBe('/country/ca/province/qc/city/montreal');
  });
  it('slugifies accented names (Montréal → montreal)', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-ca-accent-'));
    tmpDirs.push(root);
    const placesSrc = path.join(root, 'places-src');
    const destRoot = path.join(root, 'dest');
    fs.mkdirSync(path.join(placesSrc, 'qc'), { recursive: true });
    fs.writeFileSync(
      path.join(placesSrc, 'qc', 'all.json'),
      JSON.stringify({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'Montréal', geoid: '2466023', placefp: '66023', province: 'qc' },
            geometry: {
              type: 'Polygon',
              coordinates: [[[-73.9, 45.4], [-73.5, 45.4], [-73.5, 45.7], [-73.9, 45.7], [-73.9, 45.4]]],
            },
          },
        ],
      })
    );

    exportCensusPlaces({ placesSrc, destRoot, country: 'ca' });
    expect(fs.existsSync(path.join(destRoot, 'country/ca/province/qc/city/montreal'))).toBe(true);
  });

});
