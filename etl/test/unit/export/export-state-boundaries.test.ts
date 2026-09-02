import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { exportStateBoundaries } from '../../../layers/state/export-state-boundaries.js';
import { globeCountryOutlineUrl, globeStateShapeUrl, globeStatesBulkUrl } from '../../../../app/paths-node.js';

const ring = [
  [-97.0, 30.0],
  [-97.1, 30.0],
  [-97.1, 30.1],
  [-97.0, 30.1],
  [-97.0, 30.0],
];

describe('exportStateBoundaries', () => {
  it('writes bulk and per-state shards', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'state-export-'));
    const collection = {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          geometry: { type: 'Polygon' as const, coordinates: [ring] },
          properties: { stateCode: 'tx', stateFips: '48' },
        },
      ],
    };

    const result = exportStateBoundaries({ destRoot: tmp, statesCollection: collection });
    expect(result.bulkUrl).toBe(globeStatesBulkUrl());
    expect(result.shardUrls).toEqual([globeStateShapeUrl('tx')]);
    expect(result.countryUrl).toBe(globeCountryOutlineUrl());
    expect(fs.existsSync(path.join(tmp, 'country/us/indexes/states.json'))).toBe(true);
    expect(fs.existsSync(path.join(tmp, 'country/us/indexes/country.json'))).toBe(true);
    expect(fs.existsSync(path.join(tmp, 'country/us/state/tx.json'))).toBe(true);
  });
});
