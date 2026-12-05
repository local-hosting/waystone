import { describe, expect, it } from 'vitest';
import { buildStateIndexesFromCounties } from '../../../layers/state/states-index.js';
import type { CountyFeature } from '../../../src/types/county-feature.js';

describe('globe states index', () => {
  it('groups counties by state fips', () => {
    const features: CountyFeature[] = [
      {
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [] },
        properties: { fips: '48453', name: 'Travis' },
      },
      {
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [] },
        properties: { fips: '48113', name: 'Dallas' },
      },
    ];

    const { statesIndex, stateDetails } = buildStateIndexesFromCounties(features);
    expect(statesIndex.count).toBe(1);
    expect(statesIndex.states[0]?.code).toBe('tx');
    expect(stateDetails[0]?.counties.map((c) => c.name)).toEqual(['Dallas', 'Travis']);
    expect(stateDetails[0]?.counties.map((c) => c.url)).toEqual([
      '/country/us/county/48113',
      '/country/us/county/48453',
    ]);
  });
});
