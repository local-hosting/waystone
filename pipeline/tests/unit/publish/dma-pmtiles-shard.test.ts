import { describe, expect, it } from 'vitest';
import { georefDmaPmtilesPartKey, georefRegionLockerName } from '../../../host/lockers/constants.js';
import {
  assertPmtilesShardItemsFit,
  georefDmaPmtilesCatalogItem,
  georefDmaPmtilesShardItems,
  splitPmtilesIntoParts,
} from '../../../host/publish/dma-pmtiles-shard.js';

describe('dma-pmtiles-shard', () => {
  it('uses georef shape part keys and locker-shard manifest', () => {
    const bytes = Buffer.alloc(400_000, 0xab);
    const built = splitPmtilesIntoParts(bytes, { minzoom: 0, maxzoom: 10, featureCount: 12 }, {
      lockerName: georefRegionLockerName('northeast'),
    });
    expect(built.manifest.encoding).toBe('locker-shard');
    expect(built.manifest.lockerName).toBe('geo-region-northeast');
    expect(built.parts.length).toBeGreaterThan(0);

    const shardItems = georefDmaPmtilesShardItems(built);
    expect(shardItems[0]?.key).toBe(georefDmaPmtilesPartKey(0));
    expect(() => assertPmtilesShardItemsFit(shardItems)).not.toThrow();

    const catalogItem = georefDmaPmtilesCatalogItem(built);
    expect(catalogItem.key).toBe('georef.shape.dma.pmtiles');
    expect(JSON.stringify(catalogItem.value).includes('"data"')).toBe(false);
  });
});
