import { describe, expect, it } from 'vitest';
import { lockerAliasShardBucket } from '../../../host/lockers/shard-bucket.js';

describe('locker alias shard buckets', () => {
  it('uses the first three alias letters as the bucket', () => {
    expect(lockerAliasShardBucket('magic-walnut-dip-NAeh')).toBe('mag');
    expect(lockerAliasShardBucket('atomic-hemp-scallop-x2sX')).toBe('ato');
    expect(lockerAliasShardBucket('quaint-foggy-scallop-rNc9')).toBe('qua');
  });
});
