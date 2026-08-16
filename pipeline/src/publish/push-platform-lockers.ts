/**
 * Push existing platform lockers to the sync gateway (Rally).
 */

import type { TrustbaseSDK } from '@trustbase/sdk';
import {
  censusCellLockerName,
  censusDmaLockerName,
  georefCellLockerName,
  PLATFORM_CENSUS_CATALOG_NAME,
  PLATFORM_MANIFEST_NAME,
  PLATFORM_GEOREF_CATALOG_NAME,
  PLATFORM_VENUES_CATALOG_NAME,
  PLATFORM_GEOREF_CROSSWALKS_NAME,
  PLATFORM_SEED_SUFFIX,
} from '../lockers/index.js';
import { resolvePublishGatewayUrlForPushAsync } from './gateway-discovery.js';
import { openPlatformLocker } from './platform-locker.js';
import { listCensusCellIds, listCensusDmaSlugs, listGeorefCellIds } from './read-build.js';
import { GEOREF_US_REGIONS } from '../types/georef-regions.js';
import { georefRegionLockerName, georefRegionSeedSuffix } from '../lockers/index.js';
import {
  connectGateway,
  pushLockerToGateway,
  resolveSigningIdentityForGateway,
  type PushResult,
} from './push-gateway.js';
import { recreatePlatformLockerForActiveOperator } from './platform-locker.js';
import { operatorCanAppendPlatformLockerItems } from './platform-locker-ownership.js';
import { seedSuffixForPlatformName } from '../lockers/index.js';
import { requireActiveOperator } from './sdk-session.js';
import { publishProgressEnabled, publishVerbose } from './publish-progress.js';
import { withPublishSdk } from './sdk-session.js';
import { stripAllPublishSyncCheckpoints } from './strip-publish-sync-checkpoints.js';

export type PushPlatformLockersOptions = {
  gatewayUrl?: string;
  georef?: boolean;
  demographics?: boolean;
  markets?: boolean;
  cells?: boolean;
  georefCells?: boolean;
  georefRegions?: boolean;
  venues?: boolean;
  cellLimit?: number;
  cellIds?: string[];
  marketLimit?: number;
  marketSlugs?: string[];
  georefCellLimit?: number;
  georefCellIds?: string[];
  pushConcurrency?: number;
  claimIfNeeded?: boolean;
};

export type PushPlatformLockersResult = {
  gatewayUrl: string;
  pushed: number;
  skipped: number;
  failures: { name: string; error?: string }[];
};

function resolveTargets(options: PushPlatformLockersOptions): {
  georef: boolean;
  demographics: boolean;
  markets: boolean;
  cells: boolean;
  georefCells: boolean;
  georefRegions: boolean;
  venues: boolean;
} {
  const any = options.georef || options.demographics;
  const all = !any;
  const georef = all || options.georef === true;
  const demographics = all || options.demographics === true;
  return {
    georef,
    demographics,
    markets: options.markets !== false && demographics,
    cells: options.cells === true && demographics,
    georefCells: options.georefCells === true && georef,
    georefRegions: options.georefRegions === true && georef,
    venues: options.venues !== false && (all || options.venues === true || demographics),
  };
}

export async function pushPlatformLockers(
  options: PushPlatformLockersOptions = {}
): Promise<PushPlatformLockersResult> {
  const targets = resolveTargets(options);
  const claimIfNeeded = options.claimIfNeeded !== false;

  return withPublishSdk(async ({ sdk }) => {
    const gatewayResolved = await resolvePublishGatewayUrlForPushAsync(options.gatewayUrl);
    const gatewayUrl = gatewayResolved.url;
    const via = gatewayResolved.source === 'explicit' ? '' : ` (${gatewayResolved.source})`;
    console.error(`[deliver] rally gateway ${gatewayUrl}${via}`);
    const entries: { name: string; seedSuffix: string }[] = [];

    if (targets.georef) {
      entries.push({
        name: PLATFORM_GEOREF_CATALOG_NAME,
        seedSuffix: PLATFORM_SEED_SUFFIX.georefCatalog,
      });
      entries.push({
        name: PLATFORM_GEOREF_CROSSWALKS_NAME,
        seedSuffix: PLATFORM_SEED_SUFFIX.georefCrosswalks,
      });
      if (targets.georefRegions) {
        for (const regionId of GEOREF_US_REGIONS) {
          entries.push({
            name: georefRegionLockerName(regionId),
            seedSuffix: georefRegionSeedSuffix(regionId),
          });
        }
      }
    }
    if (targets.venues) {
      entries.push({
        name: PLATFORM_VENUES_CATALOG_NAME,
        seedSuffix: PLATFORM_SEED_SUFFIX.venuesCatalog,
      });
    }
    if (targets.demographics) {
      entries.push({
        name: PLATFORM_CENSUS_CATALOG_NAME,
        seedSuffix: PLATFORM_SEED_SUFFIX.censusCatalog,
      });
      entries.push({
        name: PLATFORM_MANIFEST_NAME,
        seedSuffix: PLATFORM_SEED_SUFFIX.platformManifest,
      });
    }
    if (targets.markets) {
      for (const dmaSlug of listCensusDmaSlugs({
        marketSlugs: options.marketSlugs,
        limit: options.marketLimit,
      })) {
        entries.push({
          name: censusDmaLockerName(dmaSlug),
          seedSuffix: `dma:${dmaSlug}`,
        });
      }
    }
    if (targets.cells) {
      for (const cellId of listCensusCellIds({
        cellIds: options.cellIds,
        limit: options.cellLimit,
      })) {
        entries.push({
          name: censusCellLockerName(cellId),
          seedSuffix: cellId,
        });
      }
    }
    if (targets.georefCells) {
      for (const cellId of listGeorefCellIds({
        cellIds: options.georefCellIds ?? options.cellIds,
        limit: options.georefCellLimit ?? options.cellLimit,
      })) {
        entries.push({
          name: georefCellLockerName(cellId),
          seedSuffix: cellId,
        });
      }
    }

    const toPush: { name: string; locker: NonNullable<Awaited<ReturnType<typeof openPlatformLocker>>> }[] =
      [];
    let skipped = 0;

    for (const entry of entries) {
      const locker = await openPlatformLocker(sdk, entry);
      if (!locker) {
        skipped += 1;
        continue;
      }
      toPush.push({ name: entry.name, locker });
    }

    const failures: { name: string; error?: string }[] = [];
    let pushed = 0;

    if (toPush.length > 0) {
      const concurrency = Math.min(options.pushConcurrency ?? 4, toPush.length);
      const queue = [...toPush];
      const results: PushResult[] = [];

      async function pushOne(entry: (typeof toPush)[number]): Promise<PushResult> {
        let signingIdentity = await resolveSigningIdentityForGateway(sdk, {
          locker: entry.locker,
          platformName: entry.name,
        });
        const client = await connectGateway(sdk, gatewayUrl, {
          locker: entry.locker,
          platformName: entry.name,
          ...(signingIdentity ? { lockerIdentity: signingIdentity } : {}),
        });
        try {
          const operator = await requireActiveOperator(sdk);
          let writableLocker = entry.locker;
          if (!operatorCanAppendPlatformLockerItems(writableLocker, operator.did)) {
            const seedSuffix = seedSuffixForPlatformName(entry.name);
            if (seedSuffix) {
              writableLocker = await recreatePlatformLockerForActiveOperator(sdk, {
                name: entry.name,
                seedSuffix,
              });
              signingIdentity = await resolveSigningIdentityForGateway(sdk, {
                locker: writableLocker,
                platformName: entry.name,
              });
            }
          }
          return await pushLockerToGateway(client, writableLocker, {
            name: entry.name,
            claimIfNeeded,
            signingIdentity,
          });
        } finally {
          await client.disconnect();
        }
      }

      async function worker(): Promise<void> {
        while (queue.length > 0) {
          const next = queue.shift();
          if (!next) return;
          results.push(await pushOne(next));
        }
      }

      await Promise.all(Array.from({ length: concurrency }, () => worker()));
      for (const r of results) {
        if (r.success) {
          pushed += 1;
        } else {
          failures.push({ name: r.name, error: r.error });
        }
      }
    }

    if (failures.length === 0 && pushed > 0) {
      stripAllPublishSyncCheckpoints();
    }

    return { gatewayUrl, pushed, skipped, failures };
  });
}

export async function pushLockerAfterPublish(
  client: Awaited<ReturnType<typeof connectGateway>>,
  locker: NonNullable<Awaited<ReturnType<typeof openPlatformLocker>>>,
  name: string,
  options: {
    claimIfNeeded: boolean;
    signingIdentity?: import('@trustbase/core').SecureResourceIdentity;
  }
): Promise<PushResult> {
  if (publishProgressEnabled() && publishVerbose()) {
    console.error(`[deliver] push ${name}`);
  }
  return pushLockerToGateway(client, locker, {
    name,
    claimIfNeeded: options.claimIfNeeded,
    signingIdentity: options.signingIdentity,
  });
}
