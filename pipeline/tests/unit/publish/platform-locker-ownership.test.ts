import { describe, expect, it } from 'vitest';
import type { Locker } from '@trustbase/sdk';
import { operatorCanAppendPlatformLockerItems } from '../../../host/publish/platform-locker-ownership.js';

function lockerWithOwnerRows(rows: Array<{ type: string; actorDid: string; payload?: Record<string, unknown> }>): Locker {
  return {
    ledger: { entries: rows },
  } as unknown as Locker;
}

describe('operatorCanAppendPlatformLockerItems', () => {
  it('allows append on an empty ledger', () => {
    expect(operatorCanAppendPlatformLockerItems(lockerWithOwnerRows([]), 'did:key:zOp')).toBe(true);
  });

  it('denies append when operator has no owner-chain grant', () => {
    const locker = lockerWithOwnerRows([
      {
        type: 'Genesis',
        actorDid: 'did:key:zOther',
        payload: { lockerDid: 'did:locker:zTest' },
      },
      {
        type: 'PermissionGrant',
        actorDid: 'did:key:zOther',
        payload: { granteeDid: 'did:key:zOther', role: 'owner' },
      },
    ]);
    expect(operatorCanAppendPlatformLockerItems(locker, 'did:key:zOp')).toBe(false);
  });
});
