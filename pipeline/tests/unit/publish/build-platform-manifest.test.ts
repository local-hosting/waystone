import { describe, expect, it } from 'vitest';
import { buildPlatformManifestV1FromSources } from '../../../host/publish/build-platform-manifest.js';

describe('buildPlatformManifestV1FromSources', () => {
  it('maps census markets, h3ToDma, and georef h3 index', () => {
    const manifest = buildPlatformManifestV1FromSources({
      censusCatalog: {
        packageId: 'demographics-conus',
        version: 1,
        description: 'test',
        dependsOn: ['georef-conus'],
        geokit: 'demographics',
        deliveryUnit: 'dma',
        lockerKeys: { catalog: 'census.catalog.v1', market: 'census.dma.v1', cell: 'census.zips' },
        markets: { louisville: 1 },
        marketCells: { louisville: ['85283477'], 'new-york': ['def456'] },
        marketCount: 2,
        cellCount: 2,
        zipCount: 10,
        missingShard: 0,
      },
      h3Index: {
        resolution: 5,
        cellCount: 1,
        map: { '85283477': 'southeast' },
      },
    });

    expect(manifest.regions).toHaveLength(2);
    expect(manifest.regions[0]?.regionId).toBe('louisville');
    expect(manifest.h3ToDma?.['85283477']).toBe('louisville');
    expect(manifest.h3ToRegion?.['85283477']?.regionId).toBe('southeast');
    expect(manifest.h3ToRegion?.['85283477']?.regionKind).toBe('admin1');
    expect(manifest.layers.some(l => l.layerId === 'geo-dma-conus')).toBe(true);
  });

  it('adds coverage layer when coverage catalog is present', () => {
    const manifest = buildPlatformManifestV1FromSources({
      censusCatalog: {
        packageId: 'demographics-conus',
        version: 1,
        description: 'test',
        dependsOn: ['georef-conus'],
        geokit: 'demographics',
        deliveryUnit: 'dma',
        lockerKeys: { catalog: 'census.catalog.v1', market: 'census.dma.v1', cell: 'census.zips' },
        markets: { louisville: 1 },
        marketCells: { louisville: ['85283477'] },
        marketCount: 1,
        cellCount: 1,
        zipCount: 1,
        missingShard: 0,
      },
      coverageCatalog: {
        packageId: 'coverage-conus',
        version: 1,
        vintage: 'fcc-fixed-2024',
        description: 'fcc',
        dependsOn: ['demographics-conus', 'georef-conus'],
        deliveryUnit: 'dma',
        lockerKeys: { catalog: 'coverage.catalog.v1', market: 'coverage.dma.v1' },
        markets: { louisville: 1 },
        marketCells: { louisville: ['85283477'] },
        marketCount: 1,
        zipCount: 1,
      },
    });

    expect(manifest.layers.some(l => l.layerId === 'coverage-conus')).toBe(true);
    expect(manifest.regions[0]?.layerIds).toContain('coverage-conus');
  });

  it('adds venues layer when brands catalog is present', () => {
    const manifest = buildPlatformManifestV1FromSources({
      censusCatalog: {
        packageId: 'demographics-conus',
        version: 1,
        description: 'test',
        dependsOn: ['georef-conus'],
        geokit: 'demographics',
        deliveryUnit: 'dma',
        lockerKeys: { catalog: 'census.catalog.v1', market: 'census.dma.v1', cell: 'census.zips' },
        markets: { louisville: 1 },
        marketCells: { louisville: ['85283477'] },
        marketCount: 1,
        cellCount: 1,
        zipCount: 1,
        missingShard: 0,
      },
      venuesBrands: { bravo: ['a'], provider_d: ['b'] },
    });

    expect(manifest.layers.some(l => l.layerId === 'venues-conus')).toBe(true);
    expect(manifest.regions.filter(r => r.regionKind === 'brand')).toHaveLength(2);
    expect(manifest.regions.some(r => r.regionId === 'att')).toBe(true);
  });
});
