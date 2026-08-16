/**
 * Resolve platform lockers by stable seed + ledger name (not shard alias).
 */

import type { SecureResourceIdentity } from '@trustbase/core';
import type { Locker, TrustbaseSDK } from '@trustbase/sdk';
import { platformSeedEntropy } from '../lockers/platform-seed-entropy.js';
import { requireActiveOperator } from './sdk-session.js';
import { operatorCanAppendPlatformLockerItems } from './platform-locker-ownership.js';

function isSnapshotNotFound(error: unknown): boolean {
  const code = (error as { code?: string })?.code;
  const message = error instanceof Error ? error.message : String(error);
  return code === 'SNAPSHOT_NOT_FOUND' || message.includes('No snapshot found');
}

export async function identityFromPlatformSeed(
  seedSuffix: string
): Promise<SecureResourceIdentity> {
  const { Mnemonic, SecureResourceIdentity: SecureResourceIdentityClass } = await import(
    '@trustbase/core'
  );
  const entropy = await platformSeedEntropy(seedSuffix);
  const mnemonic = await Mnemonic.fromEntropy(Buffer.from(entropy));
  return SecureResourceIdentityClass.create(mnemonic, { kind: 'locker' });
}

async function tryLoadLocker(
  lockers: Awaited<ReturnType<TrustbaseSDK['lockers']>>,
  identifier: string
): Promise<Locker | null> {
  try {
    return await lockers.loadLocker(identifier);
  } catch (error: unknown) {
    if (isSnapshotNotFound(error)) {
      return null;
    }
    throw error;
  }
}

async function persistLocker(locker: Locker): Promise<void> {
  const save = (locker as Locker & { save?: (opts?: { force?: boolean }) => Promise<void> }).save;
  if (typeof save === 'function') {
    await save.call(locker, { force: true });
  }
}

export async function ensurePlatformPublicViewerAccess(locker: Locker): Promise<void> {
  if (!locker._isSetup) {
    await locker.setup();
  }
  const map = locker.permissions.getMap();
  const wildcard = map['*'];
  if (wildcard === 'viewer' || wildcard === 'editor' || wildcard === 'commentor') {
    return;
  }
  map['*'] = 'viewer';
  locker.permissions.setMap(map);
  await persistLocker(locker);
}

/** Ledger name for lookup (`loadLocker('census-catalog')`) — not the shard alias. */
export async function ensurePlatformLedgerName(
  locker: Locker,
  platformName: string
): Promise<void> {
  if (locker.name === platformName) {
    return;
  }
  await locker.ledger.appendName(platformName);
  await persistLocker(locker);
}



async function removePlatformLockerBySeed(
  sdk: TrustbaseSDK,
  seedSuffix: string
): Promise<void> {
  const lockers = await sdk.lockers();
  const removeLocker = (lockers as { removeLocker?: (id: string) => Promise<void> }).removeLocker;
  if (typeof removeLocker !== 'function') {
    throw new Error('Trustbase lockers service does not expose removeLocker');
  }
  const identity = await identityFromPlatformSeed(seedSuffix);
  try {
    await removeLocker.call(lockers, identity.did);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    if (!/not found|no locker matches/i.test(message)) {
      throw error;
    }
  }
}

/**
 * Drop a poisoned local snapshot and recreate Genesis under the active operator.
 * Use after a gateway pull when Rally's owner chain was seeded by another user.
 */
export async function recreatePlatformLockerForActiveOperator(
  sdk: TrustbaseSDK,
  options: { name: string; seedSuffix: string }
): Promise<Locker> {
  await removePlatformLockerBySeed(sdk, options.seedSuffix);
  return ensurePlatformLocker(sdk, options);
}

export async function openPlatformLocker(
  sdk: TrustbaseSDK,
  options: { name: string; seedSuffix: string }
): Promise<Locker | null> {
  const lockers = await sdk.lockers();
  const identity = await identityFromPlatformSeed(options.seedSuffix);

  const byDid = await tryLoadLocker(lockers, identity.did);
  if (byDid) {
    return byDid;
  }

  const byName = await tryLoadLocker(lockers, options.name);
  if (byName?.did === identity.did) {
    return byName;
  }

  return null;
}


async function forgetStalePlatformLockerName(
  lockers: Awaited<ReturnType<TrustbaseSDK['lockers']>>,
  platformName: string,
  expectedDid: string
): Promise<void> {
  try {
    const stale = await lockers.loadLocker(platformName);
    if (stale?.did && stale.did !== expectedDid) {
      const forget = (lockers as { forgetLocker?: (id: string) => Promise<void> }).forgetLocker;
      if (typeof forget === 'function') {
        await forget.call(lockers, stale.did);
      }
    }
  } catch {
    /* no stale name collision */
  }
}

export async function ensurePlatformLocker(
  sdk: TrustbaseSDK,
  options: { name: string; seedSuffix: string }
): Promise<Locker> {
  const lockers = await sdk.lockers();
  const owner = await requireActiveOperator(sdk);
  const identity = await identityFromPlatformSeed(options.seedSuffix);
  await forgetStalePlatformLockerName(lockers, options.name, identity.did);
  const existing = await openPlatformLocker(sdk, options);
  if (existing?.did === identity.did) {
    await ensurePlatformLedgerName(existing, options.name);
    await ensurePlatformPublicViewerAccess(existing);
    return existing;
  }

  const locker = await lockers.getOrCreateLocker(identity, owner, {
    wildcardLevel: 'viewer',
    autoLoad: false,
  });

  await ensurePlatformLedgerName(locker, options.name);
  await ensurePlatformPublicViewerAccess(locker);
  return locker;
}

export { operatorCanAppendPlatformLockerItems } from './platform-locker-ownership.js';
