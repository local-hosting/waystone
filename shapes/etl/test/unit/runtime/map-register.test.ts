import { describe, expect, it, beforeEach } from 'vitest';
import {
  clearLayerDatasetMounts,
  resolveLayerDatasetMount,
} from '@local-hosting/waystone/ui/geojson-loader';
import { registerShapesCdnLayerDatasets } from '../../../../app/map/index.js';

describe('waystone-shapes map datasets', () => {
  beforeEach(() => {
    clearLayerDatasetMounts();
  });

  it('registers county/dma/state/city/zip mounts', () => {
    registerShapesCdnLayerDatasets();
    expect(resolveLayerDatasetMount('county')).toBeTypeOf('function');
    expect(resolveLayerDatasetMount('dma')).toBeTypeOf('function');
    expect(resolveLayerDatasetMount('state')).toBeTypeOf('function');
    expect(resolveLayerDatasetMount('city')).toBeTypeOf('function');
    expect(resolveLayerDatasetMount('zip')).toBeTypeOf('function');
  });
});
