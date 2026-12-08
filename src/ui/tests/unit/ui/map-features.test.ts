import { describe, expect, it } from 'vitest';

import { resolveWaystoneMapFeatures } from '../../../utils/map-features';

function context(attributes: Record<string, string>) {
  return {
    getAttribute: (name: string) => attributes[name] ?? null,
  };
}

describe('Waystone map features', () => {
  it('resolves terrain and 3D buildings independently', () => {
    const terrainOnly = resolveWaystoneMapFeatures(
      {
        setTerrain() {},
        addLayer() {},
        getStyle: () => ({
          sources: { 'mapbox-dem': { type: 'raster-dem' } },
        }),
      } as never,
      context({ provider: 'mapbox' }),
    );
    expect(terrainOnly.terrain).toBe(true);
    expect(terrainOnly.buildings3d).toBe(false);

    const buildingsOnly = resolveWaystoneMapFeatures(
      {
        addLayer() {},
        getStyle: () => ({
          sources: { composite: { type: 'vector' } },
        }),
      } as never,
      context({ provider: 'maplibre' }),
    );
    expect(buildingsOnly.terrain).toBe(false);
    expect(buildingsOnly.buildings3d).toBe(true);
  });

  it('supports configured terrain sources without claiming Mapbox-only depth styling', () => {
    const features = resolveWaystoneMapFeatures(
      {
        setTerrain() {},
        getStyle: () => ({ sources: {} }),
        getCanvas: () => ({ className: 'maplibregl-canvas' }),
      } as never,
      context({
        provider: 'maptiler',
        'api-key': 'test-key',
      }),
    );

    expect(features.terrain).toBe(true);
    expect(features.hillshade).toBe(true);
    expect(features.mapboxDepthLayers).toBe(false);
  });

  it('keeps generic providers flat when no DEM is available', () => {
    const features = resolveWaystoneMapFeatures(
      {
        setTerrain() {},
        addLayer() {},
        getStyle: () => ({ sources: { openmaptiles: { type: 'vector' } } }),
      } as never,
      context({ provider: 'open-maps' }),
    );

    expect(features.terrain).toBe(false);
    expect(features.hillshade).toBe(false);
    expect(features.buildings3d).toBe(true);
  });
});
