import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  ensurePlaceSearchRouterReady,
  ensureGeocodingRouterReady,
  getServiceForCapability,
  placeSearch,
  geocode,
} = vi.hoisted(() => ({
  ensurePlaceSearchRouterReady: vi.fn(async () => undefined),
  ensureGeocodingRouterReady: vi.fn(async () => undefined),
  getServiceForCapability: vi.fn(),
  placeSearch: vi.fn(),
  geocode: vi.fn(),
}));

vi.mock('../src/builtins', () => ({
  ensurePlaceSearchRouterReady,
  ensureGeocodingRouterReady,
}));

vi.mock('../src/services/registry', () => ({
  getServiceForCapability,
}));

import { searchPlacesWithGeocodeFallback } from '../src/search-places-with-geocode-fallback';

describe('searchPlacesWithGeocodeFallback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getServiceForCapability.mockImplementation((cap: string) => {
      if (cap === 'placeSearch') return { placeSearch };
      if (cap === 'geocoding') return { geocode };
      return null;
    });
  });

  it('returns [] for blank queries without touching routers', async () => {
    await expect(searchPlacesWithGeocodeFallback({ query: '  ' })).resolves.toEqual([]);
    expect(ensurePlaceSearchRouterReady).not.toHaveBeenCalled();
  });

  it('returns venue rows when placeSearch has hits', async () => {
    placeSearch.mockResolvedValue([
      { id: 'fsq:1', name: 'Central Market', location: [-97.74, 30.26] },
    ]);

    const results = await searchPlacesWithGeocodeFallback({
      query: '  market ',
      placeSearch: { foursquareApiKey: 'fsq' },
    });

    expect(ensurePlaceSearchRouterReady).toHaveBeenCalledWith({ foursquareApiKey: 'fsq' });
    expect(placeSearch).toHaveBeenCalledWith({
      query: 'market',
      ll: undefined,
      limit: 8,
      sort: 'RELEVANCE',
    });
    expect(ensureGeocodingRouterReady).not.toHaveBeenCalled();
    expect(results).toHaveLength(1);
  });

  it('prepends a matching city geocode when venue hits do not name that city', async () => {
    placeSearch.mockResolvedValue([
      {
        id: 'fsq:betim',
        name: 'Betinho do Sanduiche',
        address: 'Betim, MG',
        location: [-44.198, -19.954],
      },
    ]);
    geocode.mockResolvedValue({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          id: 'san-antonio-tx',
          place_type: ['municipality'],
          geometry: { type: 'Point', coordinates: [-98.495, 29.425] },
          properties: {
            name: 'San Antonio',
            place_name: 'San Antonio, Texas, United States',
          },
        },
      ],
    });

    const results = await searchPlacesWithGeocodeFallback({
      query: 'San Antonio',
      placeSearch: { foursquareApiKey: 'fsq' },
      maptilerApiKey: 'mt',
    });

    expect(results[0]).toEqual({
      id: 'san-antonio-tx',
      name: 'San Antonio',
      address: 'San Antonio, Texas, United States',
      location: [-98.495, 29.425],
    });
    expect(results[1]).toEqual(
      expect.objectContaining({
        name: 'Betinho do Sanduiche',
      }),
    );
  });

  it('keeps venue hits when geocode only finds a same-named county', async () => {
    placeSearch.mockResolvedValue([
      {
        id: 'fsq:cafe',
        name: 'HeBrews Cafe',
        address: 'Glen Elder, KS',
        location: [-98.3, 39.5],
      },
    ]);
    geocode.mockResolvedValue({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          id: 'coffee-ga',
          place_type: ['county'],
          geometry: { type: 'Point', coordinates: [-82.8, 31.5] },
          properties: {
            name: 'Coffee',
            place_name: 'Coffee, Georgia, United States',
          },
        },
      ],
    });

    const results = await searchPlacesWithGeocodeFallback({
      query: 'coffee',
      placeSearch: { foursquareApiKey: 'fsq' },
      maptilerApiKey: 'mt',
    });

    expect(results[0]).toEqual(
      expect.objectContaining({
        name: 'HeBrews Cafe',
      }),
    );
  });

  it('starts geocode before venue search resolves', async () => {
    let releaseVenues: ((rows: Array<{ id: string; name: string; location: [number, number] }>) => void) | undefined;
    placeSearch.mockImplementation(
      () =>
        new Promise((resolve) => {
          releaseVenues = resolve;
        }),
    );
    geocode.mockResolvedValue({
      type: 'FeatureCollection',
      features: [],
    });

    const pending = searchPlacesWithGeocodeFallback({
      query: 'market',
      placeSearch: { foursquareApiKey: 'fsq' },
      maptilerApiKey: 'mt',
    });

    await vi.waitFor(() => {
      expect(geocode).toHaveBeenCalled();
    });
    expect(releaseVenues).toBeTypeOf('function');
    releaseVenues?.([
      { id: 'fsq:1', name: 'Central Market', location: [-97.74, 30.26] },
    ]);

    await expect(pending).resolves.toEqual([
      { id: 'fsq:1', name: 'Central Market', location: [-97.74, 30.26] },
    ]);
  });

  it('returns venue hits when geocode fails', async () => {
    placeSearch.mockResolvedValue([
      { id: 'fsq:1', name: 'Central Market', location: [-97.74, 30.26] },
    ]);
    geocode.mockRejectedValue(new Error('geocode unavailable'));

    const results = await searchPlacesWithGeocodeFallback({
      query: 'market',
      placeSearch: { foursquareApiKey: 'fsq' },
      maptilerApiKey: 'mt',
    });

    expect(results).toEqual([
      { id: 'fsq:1', name: 'Central Market', location: [-97.74, 30.26] },
    ]);
  });

  it('falls back to geocode when venue search is empty', async () => {
    placeSearch.mockResolvedValue([]);
    geocode.mockResolvedValue({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          id: 'boston',
          geometry: { type: 'Point', coordinates: [-71.06, 42.36] },
          properties: {
            name: 'Boston',
            place_name: 'Boston, Massachusetts, United States',
          },
        },
      ],
    });

    const results = await searchPlacesWithGeocodeFallback({
      query: 'Boston',
      placeSearch: { foursquareApiKey: 'fsq' },
      maptilerApiKey: 'mt',
    });

    expect(ensureGeocodingRouterReady).toHaveBeenCalledWith({ maptilerApiKey: 'mt' });
    expect(geocode).toHaveBeenCalledWith({
      query: 'Boston',
      limit: 8,
      proximity: undefined,
    });
    expect(results).toEqual([
      {
        id: 'boston',
        name: 'Boston',
        address: 'Boston, Massachusetts, United States',
        location: [-71.06, 42.36],
      },
    ]);
  });

  it('returns [] when venues empty and no maptiler key', async () => {
    placeSearch.mockResolvedValue([]);
    await expect(
      searchPlacesWithGeocodeFallback({
        query: 'Boston',
        placeSearch: { foursquareApiKey: 'fsq' },
      }),
    ).resolves.toEqual([]);
    expect(ensureGeocodingRouterReady).not.toHaveBeenCalled();
  });

  it('throws when placeSearch capability is missing', async () => {
    getServiceForCapability.mockReturnValue(null);
    await expect(
      searchPlacesWithGeocodeFallback({
        query: 'coffee',
        placeSearch: { foursquareApiKey: 'fsq' },
      }),
    ).rejects.toThrow('Place search is not configured');
  });
});
