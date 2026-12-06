import { describe, expect, it } from 'vitest';
import { rollupGeohashMap } from '@local-hosting/waystone/core/geohash';
import { PLATFORM_GEOHASH_CROSSWALK_TIERS } from '../../../src/geohash-resolution.js';
import { buildGeohashNativeFromH3 } from '../../../src/crosswalk/geohash-native.js';

describe('buildGeohashNativeFromH3', () => {
  it('rolls up to fewer cells at coarser precisions when H3 cells span multiple geohash parents', () => {
    const native = buildGeohashNativeFromH3(
      {
        '854cc50bfffffff': ['01009'],
        '854cc55bfffffff': ['02108'],
      },
      8
    );

    expect(Object.keys(native).length).toBeGreaterThan(2);

    const tierCounts = [...PLATFORM_GEOHASH_CROSSWALK_TIERS].map((precision) => {
      if (precision === 8) return Object.keys(native).length;
      if (precision < 8) return Object.keys(rollupGeohashMap(native, precision)).length;
      return Object.keys(buildGeohashNativeFromH3(
        {
          '854cc50bfffffff': ['01009'],
          '854cc55bfffffff': ['02108'],
        },
        precision,
      )).length;
    });

    for (let index = 1; index < 8; index += 1) {
      expect(tierCounts[index]).toBeGreaterThanOrEqual(tierCounts[index - 1]!);
    }
    expect(tierCounts[7]).toBeGreaterThanOrEqual(tierCounts[6]!);
  });
});
