import { describe, expect, it } from 'vitest';
import {
  countiesBulkUrl,
  countyShapeUrl,
  globeCountyShapeUrl,
  globeStatesBulkUrl,
  resolveShapesCdnUrl,
  stateCitiesBulkUrl,
  stateCitiesCatalogUrl,
  statesBulkUrl,
} from '../../../../src/paths.js';

describe('fieldwise-shapes paths', () => {
  const base = 'https://mapto.link';

  it('builds county and state URLs', () => {
    expect(resolveShapesCdnUrl(base, globeCountyShapeUrl('36047'))).toBe(
      'https://mapto.link/country/us/county/36047'
    );
    expect(resolveShapesCdnUrl(base, globeStatesBulkUrl())).toBe(
      'https://mapto.link/country/us/indexes/states.json'
    );
  });

  it('builds client URL helpers used by the CDN client', () => {
    expect(globeCountyShapeUrl('36047')).toBe('/country/us/county/36047');
    expect(countyShapeUrl(base, '36047')).toBe('https://mapto.link/country/us/county/36047');
    expect(stateCitiesCatalogUrl(base, 'ny')).toBe(
      'https://mapto.link/country/us/state/ny/city/index.json'
    );
    expect(stateCitiesBulkUrl(base, 'ny')).toBe('https://mapto.link/country/us/state/ny/cities');
    expect(countiesBulkUrl(base)).toBe('https://mapto.link/country/us/indexes/counties.json');
    expect(statesBulkUrl(base)).toBe('https://mapto.link/country/us/indexes/states.json');
  });
});
