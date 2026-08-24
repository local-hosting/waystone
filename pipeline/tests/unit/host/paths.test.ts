import { describe, expect, it } from 'vitest';
import {
  globeCountyShapeUrl,
  globeStatesBulkUrl,
  resolveShapesCdnUrl,
} from '../../../../host/paths.js';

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
});
