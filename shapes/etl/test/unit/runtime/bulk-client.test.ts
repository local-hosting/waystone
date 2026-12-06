import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  clearBoundaryOutlineCache,
  fetchCountiesBulkGeoJson,
  fetchStatesBulkGeoJson,
  prefetchBoundaryOutlines,
} from '../../../../app/core/bulk.js';

const statesCollection: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { state: 'tx' },
      geometry: { type: 'Polygon', coordinates: [] },
    },
  ],
};

describe('waystone-shapes bulk client', () => {
  beforeEach(() => {
    clearBoundaryOutlineCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetchStatesBulkGeoJson parses states bulk payload', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      headers: { get: () => 'application/json' },
      text: async () => JSON.stringify(statesCollection),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const data = await fetchStatesBulkGeoJson({ baseUrl: 'https://shapes.example' });
    expect(data?.features).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('fetchCountiesBulkGeoJson returns null on failed fetch', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      headers: { get: () => null },
      text: async () => '',
    }));
    vi.stubGlobal('fetch', fetchMock);

    const data = await fetchCountiesBulkGeoJson({ baseUrl: 'https://shapes.example' });
    expect(data).toBeNull();
  });

  it('prefetchBoundaryOutlines warms state bulk endpoint by default', () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      headers: { get: () => 'application/json' },
      text: async () => JSON.stringify(statesCollection),
    }));
    vi.stubGlobal('fetch', fetchMock);

    prefetchBoundaryOutlines({ baseUrl: 'https://shapes.example' });
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('prefetchBoundaryOutlines can warm county bulk when requested', () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      headers: { get: () => 'application/json' },
      text: async () => JSON.stringify(statesCollection),
    }));
    vi.stubGlobal('fetch', fetchMock);

    prefetchBoundaryOutlines({ baseUrl: 'https://shapes.example', counties: true });
    expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});
