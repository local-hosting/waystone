import { describe, expect, it } from 'vitest';
import type { DmaRegionClusterIndex } from '../../../../app/types/dma.js';
import {
  dmaCatalogEntriesFromRegionIndex,
  dmaRegionBySlugFromRegionIndex,
  mergeDmaFeaturesBySlug,
  resolveRegionIdsForViewportBounds,
} from '../../../../app/layers/dma-regions.js';

const regionIndex: DmaRegionClusterIndex = {
  version: 1,
  regions: 'country/us/dma/regions',
  resolution: 1,
  h3CellRegions: {},
  entries: [
    {
      regionId: 'southeast',
      url: '/country/us/market/dma/regions/southeast.json',
      marketCount: 2,
      bbox: [-90, 30, -75, 37],
      markets: ['atlanta', 'charlotte'],
    },
    {
      regionId: 'southwest',
      url: '/country/us/market/dma/regions/southwest.json',
      marketCount: 2,
      bbox: [-110, 29, -95, 37],
      markets: ['austin', 'dallas-ft-worth'],
    },
  ],
};

describe('fieldwise-shapes dma regions', () => {
  it('dmaCatalogEntriesFromRegionIndex flattens region slugs', () => {
    const entries = dmaCatalogEntriesFromRegionIndex(regionIndex);
    expect(entries).toEqual([
      { slug: 'atlanta', region: 'southeast' },
      { slug: 'charlotte', region: 'southeast' },
      { slug: 'austin', region: 'southwest' },
      { slug: 'dallas-ft-worth', region: 'southwest' },
    ]);
  });

  it('dmaRegionBySlugFromRegionIndex maps slug to region id', () => {
    const bySlug = dmaRegionBySlugFromRegionIndex(regionIndex);
    expect(bySlug.get('austin')).toBe('southwest');
    expect(bySlug.get('charlotte')).toBe('southeast');
  });

  it('resolveRegionIdsForViewportBounds returns intersecting regions', () => {
    const regionIds = resolveRegionIdsForViewportBounds(regionIndex, {
      west: -100,
      south: 30,
      east: -96,
      north: 35,
    });
    expect(regionIds).toEqual(['southwest']);
  });

  it('mergeDmaFeaturesBySlug keeps one feature per slug', () => {
    const target = new Map<string, GeoJSON.Feature>();
    const collection: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { slug: 'austin' },
          geometry: { type: 'Polygon', coordinates: [] },
        },
        {
          type: 'Feature',
          properties: { slug: 'austin' },
          geometry: { type: 'MultiPolygon', coordinates: [] },
        },
      ],
    };

    const added = mergeDmaFeaturesBySlug(target, collection);
    expect(added).toBe(1);
    expect(target.get('austin')?.geometry.type).toBe('Polygon');
  });
});
