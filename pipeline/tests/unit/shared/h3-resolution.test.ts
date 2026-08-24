import { describe, expect, it } from 'vitest';
import {
  PLATFORM_H3_CROSSWALK_EXPORT_TIERS,
  PLATFORM_H3_CROSSWALK_TIERS,
  PLATFORM_H3_HERO_RESOLUTION,
  PLATFORM_H3_REFERENCE_RESOLUTION,
  PLATFORM_H3_RESOLUTION,
  VENUE_H3_RESOLUTION,
} from '../../../src/h3-resolution.js';
import { H3_RES_GEOREF, H3_RES_REFERENCE, H3_RES_SYNC } from '../../../src/repo-paths.js';

describe('h3-resolution', () => {
  it('defines r0 hero, r1 place sync, and r4 rollup', () => {
    expect(PLATFORM_H3_HERO_RESOLUTION).toBe(0);
    expect(PLATFORM_H3_RESOLUTION).toBe(1);
    expect(PLATFORM_H3_REFERENCE_RESOLUTION).toBe(4);
    expect(VENUE_H3_RESOLUTION).toBe(PLATFORM_H3_RESOLUTION);
  });

  it('includes full h3-js CDN crosswalk tiers (r0–r15)', () => {
    expect(PLATFORM_H3_CROSSWALK_TIERS).toEqual(
      Array.from({ length: 16 }, (_, index) => index)
    );
  });

  it('exports r0–r7 to CDN (r8+ too large for CONUS dist)', () => {
    expect(PLATFORM_H3_CROSSWALK_EXPORT_TIERS).toEqual(
      Array.from({ length: 8 }, (_, index) => index)
    );
  });

  it('paths aliases match platform constants', () => {
    expect(H3_RES_SYNC).toBe(PLATFORM_H3_RESOLUTION);
    expect(H3_RES_GEOREF).toBe(PLATFORM_H3_RESOLUTION);
    expect(H3_RES_REFERENCE).toBe(PLATFORM_H3_REFERENCE_RESOLUTION);
  });
});
