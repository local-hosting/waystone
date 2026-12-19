import { describe, it, expect, afterEach, vi } from 'vitest';
import {
  OverturePlacesService,
  buildOverturePlacesUrl,
  normalizeOverturePlace,
} from '../src/overture-places-service';
import type { OverturePlaceFeature } from '../src/types/overture-places';

const cafe: OverturePlaceFeature = {
  type: 'Feature',
  id: '08f2a100d2b6ca4b03b7d3c1e1c4b0a1',
  geometry: { type: 'Point', coordinates: [-86.78, 36.16] },
  properties: {
    names: { primary: 'Bean There' },
    categories: { primary: 'coffee_shop', alternate: ['cafe'] },
    addresses: [{ freeform: '123 Main St', locality: 'Nashville', region: 'TN' }],
    websites: ['https://example.com'],
    phones: ['+16155550100'],
  },
};

describe('@local-hosting/waystone/overture', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds a places url with location, query, and categories', () => {
    const url = buildOverturePlacesUrl('/api/overture/places', {
      ll: [-86.78, 36.16],
      query: 'coffee',
      categories: ['coffee_shop', 'cafe'],
      limit: 5,
    });
    expect(url).toBe(
      '/api/overture/places?limit=5&lat=36.16&lng=-86.78&radius=1000&q=coffee&categories=coffee_shop%2Ccafe'
    );
  });

  it('appends to a places url that already has a query string', () => {
    const url = buildOverturePlacesUrl('https://places.example.com/search?release=2026-11', {
      query: 'museum',
    });
    expect(url).toBe('https://places.example.com/search?release=2026-11&limit=20&q=museum');
  });

  it('normalizes overture place features', () => {
    const result = normalizeOverturePlace(cafe, [-86.78, 36.16]);
    expect(result).toMatchObject({
      id: cafe.id,
      name: 'Bean There',
      location: [-86.78, 36.16],
      categories: ['coffee_shop', 'cafe'],
      address: '123 Main St, Nashville, TN',
      distance: 0,
      contact: { phone: '+16155550100', website: 'https://example.com' },
    });
  });

  it('drops features without an id or point geometry', () => {
    expect(normalizeOverturePlace({ ...cafe, id: undefined })).toBeNull();
    expect(
      normalizeOverturePlace({ ...cafe, geometry: { type: 'Polygon', coordinates: [] } })
    ).toBeNull();
  });

  it('requires a placesUrl on initialize', async () => {
    await expect(new OverturePlacesService().initialize({})).rejects.toThrow('placesUrl is required');
  });

  it('fetches and normalizes place search results with a bearer key', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ type: 'FeatureCollection', features: [cafe, { id: 'no-geometry' }] }))
    );
    vi.stubGlobal('fetch', fetchMock);

    const service = new OverturePlacesService();
    await service.initialize({ placesUrl: 'https://places.example.com/search', apiKey: 'overture-key' });
    const results = await service.placeSearch({ ll: [-86.78, 36.16], categories: ['coffee_shop'] });

    expect(results.map((result) => result.name)).toEqual(['Bean There']);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('https://places.example.com/search?'),
      { headers: { Authorization: 'Bearer overture-key' } }
    );
  });
});
