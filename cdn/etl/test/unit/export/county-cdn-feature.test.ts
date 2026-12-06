import { describe, expect, it } from 'vitest';
import {
  countyDisplayName,
  toCdnCountyFeature,
} from '../../../layers/county/county-cdn-feature.js';
import type { CountyFeature } from '../../../src/types/county-feature.js';

describe('county cdn feature', () => {
  it('includes dmaSlug and region when provided', () => {
    const feature: CountyFeature = {
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [] },
      properties: {
        fips: '01101',
        countyName: 'Montgomery',
        dmaName: 'Montgomery, AL DMA',
        dmaSlug: 'montgomery-selma',
      },
    };

    expect(
      toCdnCountyFeature(feature, { dmaRegionBySlug: { 'montgomery-selma': 'southeast' } }).properties
    ).toEqual({
      fips: '01101',
      name: 'Montgomery',
      dmaSlug: 'montgomery-selma',
      region: 'southeast',
    });
  });

  it('prefers name when already present', () => {
    expect(
      countyDisplayName({ fips: '06009', name: 'Calaveras', countyName: 'Old' })
    ).toBe('Calaveras');
  });
});
