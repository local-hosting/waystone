import { describe, expect, it } from 'vitest';
import { cellPolicyKey, defaultCellPolicy } from '../../../../host/stacks/venue-cells/seed-default-policy.js';

describe('defaultCellPolicy', () => {
  it('allows locker registration on unclaimed cells', () => {
    const policy = defaultCellPolicy('8a2a1072b59ffff', 10);
    expect(policy.allowLockerRegistration).toBe(true);
  });

  it('builds cell policy key', () => {
    expect(cellPolicyKey('8a2a1072b59ffff', 10)).toBe('cell.policy.8a2a1072b59ffff@r10');
  });
});
