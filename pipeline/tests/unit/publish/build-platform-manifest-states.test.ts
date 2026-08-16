import { describe, expect, it } from 'vitest';
import { buildPlatformManifestV1FromSources } from '../../../host/publish/build-platform-manifest.js';

describe('buildPlatformManifestV1FromSources admin1', () => {
  it('builds state regions and protobuf layer metadata', () => {
    const manifest = buildPlatformManifestV1FromSources({
      censusCatalog: {
        packageId: 'demographics-conus',
        version: 1,
        description: 'test',
        dependsOn: ['georef-conus'],
        geokit: 'demographics',
        deliveryUnit: 'admin1',
        lockerKeys: {
          catalog: 'census.catalog.v1',
          market: 'census.dma.v1',
          cell: 'census.zips',
          state: 'census.state.v1',
        },
        states: ['ky', 'tn'],
        stateZipCount: { ky: 100, tn: 200 },
        markets: {},
        marketCells: {},
        marketCount: 0,
        cellCount: 0,
        zipCount: 300,
        missingShard: 0,
      },
    });

    expect(manifest.layers[0]?.regionKind).toBe('admin1');
    expect(manifest.layers[0]?.payloadFormat).toBe('protobuf');
    expect(manifest.layers[0]?.payloadKey).toBe('census.state.v1');
    expect(manifest.regions).toHaveLength(2);
    expect(manifest.regions[0]?.regionId).toBe('ky');
  });
});
