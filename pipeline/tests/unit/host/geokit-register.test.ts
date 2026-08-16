import { describe, expect, it, beforeEach } from 'vitest';
import {
  clearLayerDatasetMounts,
  resolveLayerDatasetMount,
} from '@doppler-group/geokit/geojson-loader';
import { registerGlobeCdnLayerDatasets } from '../../../../host/geokit/index.js';

describe('globe-static geokit adapter', () => {
  beforeEach(() => {
    clearLayerDatasetMounts();
  });

  it('registers county/dma/state/place/zip mounts', () => {
    registerGlobeCdnLayerDatasets();
    expect(resolveLayerDatasetMount('county')).toBeTypeOf('function');
    expect(resolveLayerDatasetMount('dma')).toBeTypeOf('function');
    expect(resolveLayerDatasetMount('state')).toBeTypeOf('function');
    expect(resolveLayerDatasetMount('place')).toBeTypeOf('function');
    expect(resolveLayerDatasetMount('zip')).toBeTypeOf('function');
  });
});
