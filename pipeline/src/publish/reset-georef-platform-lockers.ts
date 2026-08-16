/**
 * Remove local georef platform lockers so the next publish recreates signed ledger Genesis.
 */

import type { TrustbaseSDK } from '@trustbase/sdk';
import {
  PLATFORM_GEOREF_CATALOG_NAME,
  PLATFORM_GEOREF_CROSSWALKS_NAME,
  PLATFORM_SEED_SUFFIX,
  georefRegionLockerName,
  georefRegionSeedSuffix,
} from '../lockers/index.js';
import { GEOREF_US_REGIONS } from '../types/georef-regions.js';
import { identityFromPlatformSeed, openPlatformLocker } from './platform-locker.js';

export type GeorefPlatformLockerTarget = {
  name: string;
  seedSuffix: string;
};

export function listGeorefPlatformLockerTargets(): GeorefPlatformLockerTarget[] {
  const entries: GeorefPlatformLockerTarget[] = [
    { name: PLATFORM_GEOREF_CATALOG_NAME, seedSuffix: PLATFORM_SEED_SUFFIX.georefCatalog },
    { name: PLATFORM_GEOREF_CROSSWALKS_NAME, seedSuffix: PLATFORM_SEED_SUFFIX.georefCrosswalks },
  ];
  for (const regionId of GEOREF_US_REGIONS) {
    entries.push({
      name: georefRegionLockerName(regionId),
      seedSuffix: georefRegionSeedSuffix(regionId),
    });
  }
  return entries;
}

export type ResetGeorefPlatformLockersResult = {
  removed: string[];
  absent: string[];
  errors: { name: string; error: string }[];
};

export async function resetGeorefPlatformLockers(
  sdk: TrustbaseSDK
): Promise<ResetGeorefPlatformLockersResult> {
  const lockers = await sdk.lockers();
  const removeLocker = (lockers as { removeLocker?: (id: string) => Promise<void> }).removeLocker;
  if (typeof removeLocker !== 'function') {
    throw new Error('Trustbase lockers service does not expose removeLocker');
  }

  const removed: string[] = [];
  const absent: string[] = [];
  const errors: { name: string; error: string }[] = [];

  for (const target of listGeorefPlatformLockerTargets()) {
    const identity = await identityFromPlatformSeed(target.seedSuffix);
    const hadLocal =
      (await openPlatformLocker(sdk, target)) != null ||
      (await lockers.loadLocker(identity.did).catch(() => null)) != null;

    try {
      await removeLocker.call(lockers, identity.did);
      if (hadLocal) {
        removed.push(target.name);
      } else {
        absent.push(target.name);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      if (/not found|no locker matches/i.test(message)) {
        absent.push(target.name);
        continue;
      }
      errors.push({ name: target.name, error: message });
    }
  }

  return { removed, absent, errors };
}
