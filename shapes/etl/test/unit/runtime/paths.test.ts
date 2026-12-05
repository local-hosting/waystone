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
} from '../../../../app/paths.js';

describe('waystone-shapes paths', () => {
  const base = 'https://shapes.example';

  it('builds county and state URLs', () => {
    expect(resolveShapesCdnUrl(base, globeCountyShapeUrl('36047'))).toBe(
      'https://shapes.example/country/us/county/36047'
    );
    expect(resolveShapesCdnUrl(base, globeStatesBulkUrl())).toBe(
      'https://shapes.example/country/us/indexes/states.json'
    );
  });

  it('builds client URL helpers used by the CDN client', () => {
    expect(globeCountyShapeUrl('36047')).toBe('/country/us/county/36047');
    expect(countyShapeUrl(base, '36047')).toBe('https://shapes.example/country/us/county/36047');
    expect(stateCitiesCatalogUrl(base, 'ny')).toBe(
      'https://shapes.example/country/us/state/ny/city/index.json'
    );
    expect(stateCitiesBulkUrl(base, 'ny')).toBe('https://shapes.example/country/us/state/ny/cities');
    expect(countiesBulkUrl(base)).toBe('https://shapes.example/country/us/indexes/counties.json');
    expect(statesBulkUrl(base)).toBe('https://shapes.example/country/us/indexes/states.json');
  });
});
