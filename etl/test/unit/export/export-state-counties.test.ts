import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { exportStateCountyCollections } from '../../../layers/county/export-state-counties.js';
import type { CountyFeature } from '../../../src/types/county-feature.js';
import { globeCountryRelPath } from '../../../../app/paths-node.js';

function sampleCounty(fips: string, name: string): CountyFeature {
  return {
    type: 'Feature',
    properties: { fips, name },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
          [0, 0],
        ],
      ],
    },
  };
}

describe('exportStateCountyCollections', () => {
  let tmp = '';

  afterEach(() => {
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
    tmp = '';
  });

  it('writes one counties.json shard per state', () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fieldwise-state-counties-'));
    const result = exportStateCountyCollections({
      destRoot: tmp,
      sourceMtimeMs: Date.now(),
      countyFeatures: [
        sampleCounty('09001', 'Fairfield'),
        sampleCounty('09003', 'Hartford'),
        sampleCounty('08001', 'Adams'),
      ],
    });

    expect(result.shardCount).toBe(2);
    expect(result.shardUrls).toEqual([
      '/country/us/state/co/counties.json',
      '/country/us/state/ct/counties.json',
    ]);

    const ctPath = path.join(tmp, globeCountryRelPath('us', 'state', 'ct', 'counties.json'));
    const coPath = path.join(tmp, globeCountryRelPath('us', 'state', 'co', 'counties.json'));
    expect(fs.existsSync(ctPath)).toBe(true);
    expect(fs.existsSync(coPath)).toBe(true);

    const ct = JSON.parse(fs.readFileSync(ctPath, 'utf8')) as { features: { properties: { fips: string } }[] };
    expect(ct.features.map((feature) => feature.properties.fips).sort()).toEqual(['09001', '09003']);
  });
});
