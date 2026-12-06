import { describe, expect, it, vi, afterEach } from 'vitest';
import {
  BOROUGH_COUNTY_ALIASES,
  resolvePlaceOrBoroughBounds,
  resolveShapeBounds,
} from '../../../../app/core/resolve-shape.js';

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

describe('waystone-shapes resolve-shape', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('exposes NYC borough county FIPS aliases', () => {
    expect(BOROUGH_COUNTY_ALIASES.brooklyn).toEqual({ state: 'ny', countyFips: '36047' });
    expect(BOROUGH_COUNTY_ALIASES.manhattan).toEqual({ state: 'ny', countyFips: '36061' });
  });

  it('resolveShapeBounds uses county FIPS fetch', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      headers: { get: () => 'application/json' },
      text: async () => JSON.stringify(countyFeature),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const bounds = await resolveShapeBounds(
      { countyFips: '36047' },
      { baseUrl: 'https://shapes.example' }
    );

    expect(bounds).toEqual([-74.05, 40.65, -73.85, 40.85]);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('resolvePlaceOrBoroughBounds falls back to borough county FIPS', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      headers: { get: () => 'application/json' },
      text: async () => JSON.stringify(countyFeature),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const bounds = await resolvePlaceOrBoroughBounds('ny', 'brooklyn', {
      baseUrl: 'https://shapes.example',
    });

    expect(bounds).toEqual([-74.05, 40.65, -73.85, 40.85]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
