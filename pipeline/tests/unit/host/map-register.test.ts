import { describe, expect, it, beforeEach } from 'vitest';
import {
  clearLayerDatasetMounts,
  resolveLayerDatasetMount,
} from '@doppler-group/geokit/geojson-loader';
import { registerGlobeCdnLayerDatasets } from '../../../../host/map/index.js';

describe('fieldwise-shapes map datasets', () => {
  beforeEach(() => {
    clearLayerDatasetMounts();
  });

  it('registers county/dma/state/city/zip mounts', () => {
    registerGlobeCdnLayerDatasets();
    expect(resolveLayerDatasetMount('county')).toBeTypeOf('function');
    expect(resolveLayerDatasetMount('dma')).toBeTypeOf('function');
    expect(resolveLayerDatasetMount('state')).toBeTypeOf('function');
    expect(resolveLayerDatasetMount('city')).toBeTypeOf('function');
    expect(resolveLayerDatasetMount('zip')).toBeTypeOf('function');
  });
});
