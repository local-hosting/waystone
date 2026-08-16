import { describe, expect, it } from 'vitest';
import { publishDistrictAggregate } from '../../../../host/stacks/venue-aggregate/publish-aggregate.js';

describe('publishDistrictAggregate', () => {
  it('withholds when below k', () => {
    const result = publishDistrictAggregate({
      vodsType: 'queue',
      contributorLockerIds: ['a', 'b'],
      regionH3Index: '8a2a1072b59ffff',
      resolution: 10,
    });
    expect(result.published).toBe(false);
  });
});
