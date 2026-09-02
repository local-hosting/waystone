import { describe, expect, it } from 'vitest';
import { buildCountryBoundaryFeature } from '../../../layers/state/build-country-boundary.js';

const boxA = [
  [-100, 30],
  [-99, 30],
  [-99, 31],
  [-100, 31],
  [-100, 30],
];
const boxB = [
  [-99, 30],
  [-98, 30],
  [-98, 31],
  [-99, 31],
  [-99, 30],
];

describe('buildCountryBoundaryFeature', () => {
  it('dissolves admin-1 divisions into one national feature', () => {
    const feature = buildCountryBoundaryFeature(
      {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { stateCode: 'tx' },
            geometry: { type: 'Polygon', coordinates: [boxA] },
          },
          {
            type: 'Feature',
            properties: { stateCode: 'ok' },
            geometry: { type: 'Polygon', coordinates: [boxB] },
          },
        ],
      },
      'us'
    );

    expect(feature.type).toBe('Feature');
    expect(feature.properties?.country).toBe('us');
    expect(feature.geometry.type === 'Polygon' || feature.geometry.type === 'MultiPolygon').toBe(
      true
    );
  });
});
