import { describe, expect, it } from 'vitest';
import { buildDmaRegionMap } from '../../../host/georef/dma-region.js';
import { GEOREF_US_REGIONS } from '../../../host/types/georef-regions.js';
import { buildRegionShapeCollection } from '../../../host/publish/build-region-geo.js';

describe('buildRegionGeo', () => {
  it('assigns DMA shapes across regions', () => {
    const map = buildDmaRegionMap();
    let total = 0;
    for (const region of GEOREF_US_REGIONS) {
      const fc = buildRegionShapeCollection(region, map);
      total += fc.features.length;
    }
    expect(total).toBeGreaterThan(100);
  });
});
