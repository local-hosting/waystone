import { describe, expect, it } from 'vitest';
import {
  GEOHASH_ZIP_INDEX_PRECISION,
  PLATFORM_GEOHASH_CROSSWALK_EXPORT_MAX,
  PLATFORM_GEOHASH_CROSSWALK_EXPORT_TIERS,
  PLATFORM_GEOHASH_CROSSWALK_TIERS,
  PLATFORM_GEOHASH_PRECISION,
} from '../../../src/geohash-resolution.js';
import { PLATFORM_H3_CROSSWALK_EXPORT_MAX } from '../../../src/h3-resolution.js';

describe('geohash-resolution', () => {
  it('defines p6 platform grid and p8 native ZIP index', () => {
    expect(PLATFORM_GEOHASH_PRECISION).toBe(6);
    expect(GEOHASH_ZIP_INDEX_PRECISION).toBe(8);
  });

  it('includes full geohash CDN crosswalk tiers (p1–p12)', () => {
    expect(PLATFORM_GEOHASH_CROSSWALK_TIERS).toEqual(
      Array.from({ length: 12 }, (_, index) => index + 1)
    );
  });

  it('exports p1–p6 to CDN (p7+ too large for CONUS dist)', () => {
    expect(PLATFORM_GEOHASH_CROSSWALK_EXPORT_MAX).toBe(PLATFORM_H3_CROSSWALK_EXPORT_MAX);
    expect(PLATFORM_GEOHASH_CROSSWALK_EXPORT_TIERS).toEqual(
      Array.from({ length: 6 }, (_, index) => index + 1)
    );
  });
});
