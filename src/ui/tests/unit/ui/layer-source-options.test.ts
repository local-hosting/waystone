import { describe, expect, it } from 'vitest';
import { layerSourceSpec } from '../../../components/elements/layer/layer-source';

describe('layerSourceSpec', () => {
  it('clusters a GeoJSON point source when asked', () => {
    expect(layerSourceSpec({
      data: { type: 'FeatureCollection', features: [] },
      cluster: true,
      clusterRadius: 42,
      promoteId: 'id',
    })).toEqual({
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
      promoteId: 'id',
      cluster: true,
      clusterRadius: 42,
    });
  });

  it('builds a raster tile source', () => {
    expect(layerSourceSpec({
      tiles: ['https://example.test/{z}/{y}/{x}'],
      tileSize: 256,
    })).toEqual({
      type: 'raster',
      tiles: ['https://example.test/{z}/{y}/{x}'],
      tileSize: 256,
    });
  });
});
