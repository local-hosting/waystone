import { describe, expect, it } from 'vitest';
import {
  globeCountyShapeUrl,
  globeStatesBulkUrl,
  resolveGlobeCdnUrl,
} from '../../../../host/paths.js';

describe('fieldwise-shapes paths', () => {
  const base = 'https://mapto.link';

  it('builds county and state URLs', () => {
    expect(resolveGlobeCdnUrl(base, globeCountyShapeUrl('36047'))).toBe(
      'https://mapto.link/country/us/county/36047'
    );
    expect(resolveGlobeCdnUrl(base, globeStatesBulkUrl())).toBe(
      'https://mapto.link/us/indexes/states.json'
    );
  });
});
