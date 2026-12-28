import { afterEach, describe, expect, it, vi } from 'vitest';
import { boundsForCountryFeatures, loadCountryBoundaries } from '../../../utils/country-outlines';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('loadCountryBoundaries', () => {
  it('loads and caches a FeatureCollection', async () => {
    const collection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { kind: 'country', country: 'us', name: 'United States' },
          geometry: { type: 'Polygon', coordinates: [[[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]] },
        },
      ],
    };
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => collection,
    }));
    vi.stubGlobal('fetch', fetchMock);

    const first = await loadCountryBoundaries('https://example.test/boundaries.json');
    const second = await loadCountryBoundaries('https://example.test/boundaries.json');
    expect(first.features).toHaveLength(1);
    expect(second).toBe(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('boundsForCountryFeatures', () => {
  it('returns a bbox for polygon features', () => {
    const bounds = boundsForCountryFeatures([
      {
        type: 'Feature',
        properties: { kind: 'country', country: 'xx' },
        geometry: { type: 'Polygon', coordinates: [[[-2, -3], [4, -3], [4, 5], [-2, 5], [-2, -3]]] },
      },
    ]);
    expect(bounds).toEqual([-2, -3, 4, 5]);
  });
});
