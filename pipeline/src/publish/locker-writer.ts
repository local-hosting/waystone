/**
 * Apply platform-publish build items to platform Trustbase lockers.
 */

import type { SecureResourceIdentity, SecureUserIdentity } from '@trustbase/core';
import type { Locker, TrustbaseSDK } from '@trustbase/sdk';
import type { LockerItemEntry } from './read-build.js';
import {
  ensurePlatformLocker,
  ensurePlatformPublicViewerAccess,
  openPlatformLocker,
} from './platform-locker.js';

export { ensurePlatformPublicViewerAccess };

export type ApplyItemsResult = {
  name: string;
  did: string;
  itemCount: number;
};

export { ensurePlatformLocker, openPlatformLocker };

export async function applyItemsToLocker(
  locker: Locker,
  items: LockerItemEntry[],
  options: { dryRun: boolean }
): Promise<number> {
  if (options.dryRun) {
    return items.length;
  }
  for (const { key, value } of items) {
    locker.setItem(key, value);
  }
  const save = (locker as Locker & { save?: (opts?: { force?: boolean }) => Promise<void> })
    .save;
  if (typeof save === 'function') {
    await save.call(locker, { force: true });
  }
  return items.length;
}

export function lockerDid(locker: Locker): string {
  return locker.did;
}

export function lockerIdentity(locker: Locker): SecureResourceIdentity {
  return locker.identity as SecureResourceIdentity;
}

export type PlatformOwner = SecureUserIdentity;
