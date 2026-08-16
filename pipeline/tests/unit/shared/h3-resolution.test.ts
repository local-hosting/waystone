import { describe, expect, it } from 'vitest';
import {
  PLATFORM_H3_CROSSWALK_TIERS,
  PLATFORM_H3_REFERENCE_RESOLUTION,
  PLATFORM_H3_RESOLUTION,
  VENUE_H3_RESOLUTION,
} from '../../../host/h3-resolution.js';
import { H3_RES_GEOREF, H3_RES_REFERENCE, H3_RES_SYNC } from '../../../host/repo-paths.js';

describe('h3-resolution', () => {
  it('defines r1 place sync and r4 rollup', () => {
    expect(PLATFORM_H3_RESOLUTION).toBe(1);
    expect(PLATFORM_H3_REFERENCE_RESOLUTION).toBe(4);
    expect(VENUE_H3_RESOLUTION).toBe(PLATFORM_H3_RESOLUTION);
  });

  it('paths aliases match platform constants', () => {
    expect(H3_RES_SYNC).toBe(PLATFORM_H3_RESOLUTION);
    expect(H3_RES_GEOREF).toBe(PLATFORM_H3_RESOLUTION);
    expect(H3_RES_REFERENCE).toBe(PLATFORM_H3_REFERENCE_RESOLUTION);
  });
});
