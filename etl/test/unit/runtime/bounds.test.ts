import { describe, expect, it } from 'vitest';
import { boundsFromFeature, boundsFromFeatures } from '../../../../app/client/bounds.js';

const countyFeature: GeoJSON.Feature = {
  type: 'Feature',
  properties: { fips: '36047' },
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [-74.05, 40.65],
        [-73.85, 40.65],
        [-73.85, 40.85],
        [-74.05, 40.85],
        [-74.05, 40.65],
      ],
    ],
  },
};

describe('fieldwise-shapes client bounds', () => {
  it('boundsFromFeature returns bbox for a polygon feature', () => {
    expect(boundsFromFeature(countyFeature)).toEqual([-74.05, 40.65, -73.85, 40.85]);
  });

  it('boundsFromFeature returns null when geometry is missing', () => {
    expect(boundsFromFeature({ type: 'Feature', properties: {}, geometry: null as never })).toBeNull();
  });

  it('boundsFromFeatures unions multiple features', () => {
    const second: GeoJSON.Feature = {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-73.8, 40.6],
            [-73.6, 40.6],
            [-73.6, 40.8],
            [-73.8, 40.8],
            [-73.8, 40.6],
          ],
        ],
      },
    };

    expect(boundsFromFeatures([countyFeature, second])).toEqual([-74.05, 40.6, -73.6, 40.85]);
  });

  it('boundsFromFeatures returns null for an empty list', () => {
    expect(boundsFromFeatures([])).toBeNull();
  });
});
