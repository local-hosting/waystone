/**
 * Publish platform-publish `build/` output to platform Trustbase lockers.
 */

import type { TrustbaseSDK } from '@trustbase/sdk';
import {
  censusCellLockerName,
  censusDmaLockerName,
  coverageDmaLockerName,
  migrationRegionLockerName,
  weatherRegionLockerName,
  georefCellLockerName,
  georefRegionLockerName,
  georefRegionSeedSuffix,
  PLATFORM_CENSUS_CATALOG_NAME,
  PLATFORM_COVERAGE_CATALOG_NAME,
  PLATFORM_MIGRATION_CATALOG_NAME,
  PLATFORM_WEATHER_CATALOG_NAME,
  PLATFORM_VENUES_CATALOG_NAME,
  PLATFORM_MANIFEST_NAME,
  PLATFORM_GEOREF_CATALOG_NAME,
  PLATFORM_GEOREF_CROSSWALKS_NAME,
  PLATFORM_LOCKER_KEYS,
  GEOREF_CROSSWALK_FILE_TO_KEY,
  georefCrosswalkShardLockerName,
  PLATFORM_SEED_SUFFIX,
  venuesBrandLockerName,
  venuesBrandSeedSuffix,
} from '../lockers/index.js';
import { readDmaRegionMap } from '../georef/dma-region.js';
import { GEOREF_US_REGIONS, type GeorefUsRegionId } from '../types/georef-regions.js';
import { buildRegionGeo, regionLockerItems } from './build-region-geo.js';
import { resolvePublishGatewayUrlForPushAsync } from './gateway-discovery.js';
import {
  assertLockerItemsFit,
  assertLockerSnapshotFits,
  chunkLockerItemEntries,
  LOCKER_SYNC_MAX_BYTES,
} from './locker-size-budget.js';
import {
  applyItemsToLocker,
  ensurePlatformLocker,
  ensurePlatformPublicViewerAccess,
} from './locker-writer.js';
import {
  assertBuildDirsExist,
  censusCatalogItem,
  censusCellItem,
  censusDmaItem,
  listCensusStateAbbrs,
  platformStateLockerItems,
  platformStateLockerLabel,
  coverageCatalogItem,
  coverageDmaItem,
  migrationCatalogItem,
  migrationRegionItem,
  weatherCatalogItem,
  weatherRegionItem,
  georefCatalogItem,
  georefCellItems,
  georefCatalogLockerItems,
  georefGlobalCrosswalkItems,
  listCensusCellIds,
  listCensusDmaSlugs,
  listCoverageDmaSlugs,
  coverageBuildReady,
  migrationBuildReady,
  listMigrationRegionIds,
  weatherBuildReady,
  listWeatherRegionIds,
  listGeorefCellIds,
  platformManifestItem,
  venuesBrandsBuildReady,
  venuesCatalogLockerItems,
  venuesBrandItem,
  listVenueBrandSlugsForPublish,
  venuesGeopointsBuildReady,
} from './read-build.js';
import { connectGateway, resolveSigningIdentityForGateway } from './push-gateway.js';
import { pushLockerAfterPublish } from './push-platform-lockers.js';
import { reportDeliverProgress } from './publish-progress.js';
import { recreatePlatformLockerForActiveOperator } from './platform-locker.js';
import { operatorCanAppendPlatformLockerItems } from './platform-locker-ownership.js';
import { seedSuffixForPlatformName } from '../lockers/index.js';
import { requireActiveOperator } from './sdk-session.js';
import { resetGeorefPlatformLockers } from './reset-georef-platform-lockers.js';
import { withPublishSdk } from './sdk-session.js';
import {
  removePublishSyncCheckpointsForLocker,
  resolvePublishUserLockerSliceRoot,
  stripAllPublishSyncCheckpoints,
} from './strip-publish-sync-checkpoints.js';
import { ingestPublishedRegistryPackages } from './registry-ingest.js';

export type PublishPlatformLockersOptions = {
  dryRun?: boolean;
  push?: boolean;
  gatewayUrl?: string;
  georef?: boolean;
  demographics?: boolean;
  coverage?: boolean;
  migration?: boolean;
  weather?: boolean;
  markets?: boolean;
  cells?: boolean;
  georefCells?: boolean;
  georefRegions?: boolean;
  venues?: boolean;
  cellLimit?: number;
  cellIds?: string[];
  marketLimit?: number;
  marketSlugs?: string[];
  brandLimit?: number;
  brandSlugs?: string[];
  states?: boolean;
  stateLimit?: number;
  stateAbbrs?: string[];
  georefCellLimit?: number;
  georefCellIds?: string[];
  pushConcurrency?: number;
  skipTiles?: boolean;
  resetGeoref?: boolean;
};

export type PublishLockerSummary = {
  name: string;
  did?: string;
  itemCount: number;
};

export type PublishPlatformLockersResult = {
  dryRun: boolean;
  pushed: boolean;
  gatewayUrl?: string;
  lockers: PublishLockerSummary[];
  pushFailures: { name: string; error?: string }[];
};

function resolveTargets(options: PublishPlatformLockersOptions): {
  georef: boolean;
  demographics: boolean;
  coverage: boolean;
  migration: boolean;
  weather: boolean;
  markets: boolean;
  coverageMarkets: boolean;
  migrationRegions: boolean;
  weatherRegions: boolean;
  cells: boolean;
  states: boolean;
  georefCells: boolean;
  georefRegions: boolean;
  venues: boolean;
  venueBrands: boolean;
} {
  const any = options.georef || options.demographics || options.coverage || options.migration || options.weather;
  const all = !any;
  const georef = all || options.georef === true;
  const demographics = all || options.demographics === true;
  const coverageReady = coverageBuildReady();
  const migrationReady = migrationBuildReady();
  const weatherReady = weatherBuildReady();
  const venuesReady = venuesBrandsBuildReady();
  const venuesGeopointsReady = venuesGeopointsBuildReady();
  const coverage =
    options.coverage === true || (all && coverageReady) || (demographics && options.coverage !== false && coverageReady);
  const migration =
    options.migration === true || (all && migrationReady) || (demographics && options.migration !== false && migrationReady);
  const weather =
    options.weather === true || (all && weatherReady) || (demographics && options.weather !== false && weatherReady);
  return {
    georef,
    demographics,
    coverage,
    migration,
    weather,
    states: options.states === true && demographics,
    markets: options.markets !== false && demographics && options.states !== true,
    coverageMarkets: options.markets !== false && coverage,
    migrationRegions: options.markets !== false && migration,
    weatherRegions: options.markets !== false && weather,
    cells: options.cells === true && demographics,
    georefCells: options.georefCells === true && georef,
    georefRegions: options.georefRegions === true && georef,
    venues: options.venues !== false && (all || options.venues === true || demographics) && venuesReady,
    venueBrands:
      options.venues !== false &&
      (all || options.venues === true || demographics) &&
      venuesGeopointsReady &&
      options.markets !== false,
  };
}

function shouldPushToGateway(options: PublishPlatformLockersOptions, dryRun: boolean): boolean {
  if (dryRun || options.push === false) {
    return false;
  }
  return options.push === true || process.env.PLATFORM_PUBLISH_PUSH === '1';
}

type CatalogPublishResult = {
  summary: PublishLockerSummary;
  locker?: Awaited<ReturnType<typeof ensurePlatformLocker>>;
};

async function ensureWritablePlatformLocker(
  sdk: TrustbaseSDK,
  locker: Awaited<ReturnType<typeof ensurePlatformLocker>>,
  platformName: string
): Promise<Awaited<ReturnType<typeof ensurePlatformLocker>>> {
  const operator = await requireActiveOperator(sdk);
  if (operatorCanAppendPlatformLockerItems(locker, operator.did)) {
    return locker;
  }
  const seedSuffix = seedSuffixForPlatformName(platformName);
  if (!seedSuffix) {
    return locker;
  }
  return recreatePlatformLockerForActiveOperator(sdk, { name: platformName, seedSuffix });
}

async function writeLockerItemsAndMaybePush(
  sdk: TrustbaseSDK,
  options: {
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
    locker: Awaited<ReturnType<typeof ensurePlatformLocker>>;
    name: string;
    items: { key: string; value: unknown }[];
  }
): Promise<number> {
  const { gatewayUrl, pushFailures, locker, name, items } = options;
  const writableLocker = await ensureWritablePlatformLocker(sdk, locker, name);
  const itemCount = await applyItemsToLocker(writableLocker, items, { dryRun: false });
  await ensurePlatformPublicViewerAccess(writableLocker);

  if (!gatewayUrl) {
    return itemCount;
  }

  const signingIdentity = await resolveSigningIdentityForGateway(sdk, {
    locker: writableLocker,
    platformName: name,
  });
  const client = await connectGateway(sdk, gatewayUrl, {
    locker: writableLocker,
    platformName: name,
    ...(signingIdentity ? { lockerIdentity: signingIdentity } : {}),
  });
  try {
    const result = await pushLockerAfterPublish(client, writableLocker, name, {
      claimIfNeeded: true,
      signingIdentity,
    });
    if (!result.success) {
      pushFailures.push({ name, error: result.error });
    } else {
      const sliceRoot = resolvePublishUserLockerSliceRoot();
      removePublishSyncCheckpointsForLocker(sliceRoot, writableLocker.did);
    }
    return itemCount;
  } finally {
    await client.disconnect();
  }
}

async function publishNamedLocker(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
    name: string;
    seedSuffix: string;
    items: { key: string; value: unknown }[];
  }
): Promise<CatalogPublishResult> {
  if (options.dryRun) {
    return {
      summary: { name: options.name, itemCount: options.items.length },
    };
  }
  const locker = await ensurePlatformLocker(sdk, {
    name: options.name,
    seedSuffix: options.seedSuffix,
  });
  let itemCount = 0;
  try {
    itemCount = await writeLockerItemsAndMaybePush(sdk, {
      gatewayUrl: options.gatewayUrl,
      pushFailures: options.pushFailures,
      locker,
      name: options.name,
      items: options.items,
    });
  } catch {
    return {
      summary: { name: options.name, did: locker.did, itemCount: 0 },
      locker,
    };
  }
  return {
    summary: { name: options.name, did: locker.did, itemCount },
    locker,
  };
}

async function publishGeorefRegion(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
    skipTiles?: boolean;
    regionId: GeorefUsRegionId;
    dmaRegionMap: ReturnType<typeof readDmaRegionMap>;
  }
): Promise<CatalogPublishResult | null> {
  const built = buildRegionGeo(options.regionId, options.dmaRegionMap, {
    skipTiles: options.skipTiles,
  });
  if (built.shapes.features.length === 0) {
    return null;
  }
  const name = georefRegionLockerName(options.regionId);
  return publishNamedLocker(sdk, {
    ...options,
    name,
    seedSuffix: georefRegionSeedSuffix(options.regionId),
    items: regionLockerItems(built, { gatewayUrl: options.gatewayUrl }),
  });
}

async function publishGeorefCatalog(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
    skipTiles?: boolean;
  }
): Promise<CatalogPublishResult> {
  return publishNamedLocker(sdk, {
    ...options,
    name: PLATFORM_GEOREF_CATALOG_NAME,
    seedSuffix: PLATFORM_SEED_SUFFIX.georefCatalog,
    items: georefCatalogLockerItems(),
  });
}

async function publishGeorefRegions(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
    skipTiles?: boolean;
  }
): Promise<{ summaries: PublishLockerSummary[] }> {
  const dmaRegionMap = readDmaRegionMap();
  const summaries: PublishLockerSummary[] = [];
  for (let i = 0; i < GEOREF_US_REGIONS.length; i++) {
    const regionId = GEOREF_US_REGIONS[i]!;
    if (!options.dryRun) {
      reportDeliverProgress('geo region', i, GEOREF_US_REGIONS.length, regionId);
    }
    const result = await publishGeorefRegion(sdk, { ...options, regionId, dmaRegionMap });
    if (result) {
      summaries.push(result.summary);
    }
  }
  return { summaries };
}

async function publishGeorefCrosswalkShards(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  },
): Promise<CatalogPublishResult[]> {
  const items = georefGlobalCrosswalkItems();
  const results: CatalogPublishResult[] = [];
  const shardNames: string[] = [];

  for (const item of items) {
    const chunks = chunkLockerItemEntries(item, LOCKER_SYNC_MAX_BYTES);
    const stem = Object.entries(GEOREF_CROSSWALK_FILE_TO_KEY).find(
      ([, key]) => key === item.key,
    )?.[0];

    for (let part = 0; part < chunks.length; part++) {
      const shardName =
        stem !== undefined
          ? georefCrosswalkShardLockerName(stem, chunks.length > 1 ? part : undefined)
          : `${PLATFORM_GEOREF_CROSSWALKS_NAME}-shard-${results.length}`;
      shardNames.push(shardName);
      const seedSuffix =
        stem !== undefined
          ? chunks.length > 1
            ? `${PLATFORM_SEED_SUFFIX.georefCrosswalks}:${stem}:${part}`
            : `${PLATFORM_SEED_SUFFIX.georefCrosswalks}:${stem}`
          : `${PLATFORM_SEED_SUFFIX.georefCrosswalks}:${results.length}`;
      const result = await publishNamedLocker(sdk, {
        ...options,
        name: shardName,
        seedSuffix,
        items: [chunks[part]!],
      });
      results.push(result);
    }
  }

  const manifestItem = {
    key: PLATFORM_LOCKER_KEYS.georefCrosswalksManifest,
    value: { version: 1, shards: shardNames, itemKeys: items.map((i) => i.key) },
  };
  assertLockerSnapshotFits([manifestItem], LOCKER_SYNC_MAX_BYTES);
  const catalog = await publishNamedLocker(sdk, {
    ...options,
    name: PLATFORM_GEOREF_CROSSWALKS_NAME,
    seedSuffix: PLATFORM_SEED_SUFFIX.georefCrosswalks,
    items: [manifestItem],
  });
  results.push(catalog);
  return results;
}

async function publishGeorefCrosswalks(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<CatalogPublishResult> {
  const shards = await publishGeorefCrosswalkShards(sdk, options);
  const catalog = shards[shards.length - 1];
  return catalog ?? { summary: { name: PLATFORM_GEOREF_CROSSWALKS_NAME, itemCount: 0 } };
}


async function publishPlatformManifest(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<CatalogPublishResult> {
  return publishNamedLocker(sdk, {
    ...options,
    name: PLATFORM_MANIFEST_NAME,
    seedSuffix: PLATFORM_SEED_SUFFIX.platformManifest,
    items: [platformManifestItem()],
  });
}

async function publishCensusCatalog(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<CatalogPublishResult> {
  return publishNamedLocker(sdk, {
    ...options,
    name: PLATFORM_CENSUS_CATALOG_NAME,
    seedSuffix: PLATFORM_SEED_SUFFIX.censusCatalog,
    items: [censusCatalogItem()],
  });
}

async function publishVenuesCatalog(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<CatalogPublishResult> {
  return publishNamedLocker(sdk, {
    ...options,
    name: PLATFORM_VENUES_CATALOG_NAME,
    seedSuffix: PLATFORM_SEED_SUFFIX.venuesCatalog,
    items: venuesCatalogLockerItems(),
  });
}

async function publishVenueBrands(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    brandLimit?: number;
    brandSlugs?: string[];
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<{ summaries: PublishLockerSummary[] }> {
  const brandSlugs = listVenueBrandSlugsForPublish({
    brandSlugs: options.brandSlugs,
    limit: options.brandLimit,
  });
  const summaries: PublishLockerSummary[] = [];
  const total = brandSlugs.length;

  for (let index = 0; index < brandSlugs.length; index++) {
    const brandSlug = brandSlugs[index]!;
    const lockerName = venuesBrandLockerName(brandSlug);
    let items: { key: string; value: unknown }[];
    try {
      items = [venuesBrandItem(brandSlug)];
      assertLockerItemsFit(items, LOCKER_SYNC_MAX_BYTES);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      options.pushFailures.push({ name: lockerName, error: message });
      continue;
    }

    if (options.dryRun) {
      summaries.push({ name: lockerName, itemCount: items.length });
      continue;
    }

    reportDeliverProgress('venues brand', index, total, brandSlug);
    const locker = await ensurePlatformLocker(sdk, {
      name: lockerName,
      seedSuffix: venuesBrandSeedSuffix(brandSlug),
    });
    let itemCount = 0;
    try {
      itemCount = await writeLockerItemsAndMaybePush(sdk, {
        gatewayUrl: options.gatewayUrl,
        pushFailures: options.pushFailures,
        locker,
        name: lockerName,
        items,
      });
    } catch {
      continue;
    }
    summaries.push({ name: lockerName, did: locker.did, itemCount });
  }

  return { summaries };
}

async function publishCoverageCatalog(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<CatalogPublishResult> {
  return publishNamedLocker(sdk, {
    ...options,
    name: PLATFORM_COVERAGE_CATALOG_NAME,
    seedSuffix: PLATFORM_SEED_SUFFIX.coverageCatalog,
    items: [coverageCatalogItem()],
  });
}

async function publishCoverageMarkets(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    marketLimit?: number;
    marketSlugs?: string[];
  states?: boolean;
  stateLimit?: number;
  stateAbbrs?: string[];
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<{ summaries: PublishLockerSummary[] }> {
  const dmaSlugs = listCoverageDmaSlugs({
    marketSlugs: options.marketSlugs,
    limit: options.marketLimit,
  });
  const summaries: PublishLockerSummary[] = [];
  const total = dmaSlugs.length;

  for (let index = 0; index < dmaSlugs.length; index++) {
    const dmaSlug = dmaSlugs[index]!;
    const marketName = coverageDmaLockerName(dmaSlug);
    const items = [coverageDmaItem(dmaSlug)];
    if (options.dryRun) {
      summaries.push({ name: marketName, itemCount: items.length });
      continue;
    }
    reportDeliverProgress('coverage dma', index, total, dmaSlug);
    const locker = await ensurePlatformLocker(sdk, {
      name: marketName,
      seedSuffix: `coverage-dma:${dmaSlug}`,
    });
    let itemCount = 0;
    try {
      itemCount = await writeLockerItemsAndMaybePush(sdk, {
        gatewayUrl: options.gatewayUrl,
        pushFailures: options.pushFailures,
        locker,
        name: marketName,
        items,
      });
    } catch {
      continue;
    }
    summaries.push({ name: marketName, did: locker.did, itemCount });
  }

  return { summaries };
}


async function publishPlatformStates(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    stateLimit?: number;
    stateAbbrs?: string[];
    includeMigration?: boolean;
    includeWeather?: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<{ summaries: PublishLockerSummary[] }> {
  const states = listCensusStateAbbrs({
    states: options.stateAbbrs,
    limit: options.stateLimit,
  });
  const summaries: PublishLockerSummary[] = [];
  const total = states.length;
  const includeMigration = options.includeMigration ?? migrationBuildReady();
  const includeWeather = options.includeWeather ?? weatherBuildReady();

  for (let index = 0; index < states.length; index++) {
    const stateAbbr = states[index]!;
    const lockerName = platformStateLockerLabel(stateAbbr);
    const items = platformStateLockerItems(stateAbbr, {
      census: true,
      migration: includeMigration,
      weather: includeWeather,
    });
    if (options.dryRun) {
      summaries.push({ name: lockerName, itemCount: items.length });
      continue;
    }
    reportDeliverProgress('platform state', index, total, stateAbbr);
    const locker = await ensurePlatformLocker(sdk, {
      name: lockerName,
      seedSuffix: `state:${stateAbbr}`,
    });
    let itemCount = 0;
    try {
      itemCount = await writeLockerItemsAndMaybePush(sdk, {
        gatewayUrl: options.gatewayUrl,
        pushFailures: options.pushFailures,
        locker,
        name: lockerName,
        items,
      });
    } catch {
      continue;
    }
    summaries.push({ name: lockerName, did: locker.did, itemCount });
  }

  return { summaries };
}

async function publishCensusMarkets(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    marketLimit?: number;
    marketSlugs?: string[];
  states?: boolean;
  stateLimit?: number;
  stateAbbrs?: string[];
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<{ summaries: PublishLockerSummary[] }> {
  const dmaSlugs = listCensusDmaSlugs({
    marketSlugs: options.marketSlugs,
    limit: options.marketLimit,
  });
  const summaries: PublishLockerSummary[] = [];
  const total = dmaSlugs.length;

  for (let index = 0; index < dmaSlugs.length; index++) {
    const dmaSlug = dmaSlugs[index]!;
    const marketName = censusDmaLockerName(dmaSlug);
    const items = [censusDmaItem(dmaSlug)];
    if (options.dryRun) {
      summaries.push({ name: marketName, itemCount: items.length });
      continue;
    }
    reportDeliverProgress('census dma', index, total, dmaSlug);
    const locker = await ensurePlatformLocker(sdk, {
      name: marketName,
      seedSuffix: `dma:${dmaSlug}`,
    });
    let itemCount = 0;
    try {
      itemCount = await writeLockerItemsAndMaybePush(sdk, {
        gatewayUrl: options.gatewayUrl,
        pushFailures: options.pushFailures,
        locker,
        name: marketName,
        items,
      });
    } catch {
      continue;
    }
    summaries.push({ name: marketName, did: locker.did, itemCount });
  }

  return { summaries };
}



async function publishMigrationCatalog(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<CatalogPublishResult> {
  return publishNamedLocker(sdk, {
    ...options,
    name: PLATFORM_MIGRATION_CATALOG_NAME,
    seedSuffix: PLATFORM_SEED_SUFFIX.migrationCatalog,
    items: [migrationCatalogItem()],
  });
}

async function publishMigrationRegions(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<{ summaries: PublishLockerSummary[] }> {
  const regionIds = listMigrationRegionIds();
  const summaries: PublishLockerSummary[] = [];
  const total = regionIds.length;

  for (let index = 0; index < regionIds.length; index++) {
    const regionId = regionIds[index]!;
    const lockerName = migrationRegionLockerName(regionId);
    const items = [migrationRegionItem(regionId)];
    if (options.dryRun) {
      summaries.push({ name: lockerName, itemCount: items.length });
      continue;
    }
    reportDeliverProgress('migration region', index, total, regionId);
    const locker = await ensurePlatformLocker(sdk, {
      name: lockerName,
      seedSuffix: `migration-region:${regionId}`,
    });
    let itemCount = 0;
    try {
      itemCount = await writeLockerItemsAndMaybePush(sdk, {
        gatewayUrl: options.gatewayUrl,
        pushFailures: options.pushFailures,
        locker,
        name: lockerName,
        items,
      });
    } catch {
      continue;
    }
    summaries.push({ name: lockerName, did: locker.did, itemCount });
  }

  return { summaries };
}


async function publishWeatherCatalog(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<CatalogPublishResult> {
  return publishNamedLocker(sdk, {
    ...options,
    name: PLATFORM_WEATHER_CATALOG_NAME,
    seedSuffix: PLATFORM_SEED_SUFFIX.weatherCatalog,
    items: [weatherCatalogItem()],
  });
}

async function publishWeatherRegions(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<{ summaries: PublishLockerSummary[] }> {
  const regionIds = listWeatherRegionIds();
  const summaries: PublishLockerSummary[] = [];
  const total = regionIds.length;

  for (let index = 0; index < regionIds.length; index++) {
    const regionId = regionIds[index]!;
    const lockerName = weatherRegionLockerName(regionId);
    const items = [weatherRegionItem(regionId)];
    if (options.dryRun) {
      summaries.push({ name: lockerName, itemCount: items.length });
      continue;
    }
    reportDeliverProgress('weather region', index, total, regionId);
    const locker = await ensurePlatformLocker(sdk, {
      name: lockerName,
      seedSuffix: `weather-region:${regionId}`,
    });
    let itemCount = 0;
    try {
      itemCount = await writeLockerItemsAndMaybePush(sdk, {
        gatewayUrl: options.gatewayUrl,
        pushFailures: options.pushFailures,
        locker,
        name: lockerName,
        items,
      });
    } catch {
      continue;
    }
    summaries.push({ name: lockerName, did: locker.did, itemCount });
  }

  return { summaries };
}

async function publishCensusCells(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    cellLimit?: number;
    cellIds?: string[];
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<{ summaries: PublishLockerSummary[] }> {
  const cellIds = listCensusCellIds({
    cellIds: options.cellIds,
    limit: options.cellLimit,
  });
  const summaries: PublishLockerSummary[] = [];
  const total = cellIds.length;

  for (let index = 0; index < cellIds.length; index++) {
    const cellId = cellIds[index]!;
    const cellName = censusCellLockerName(cellId);
    const items = [censusCellItem(cellId)];
    if (options.dryRun) {
      summaries.push({ name: cellName, itemCount: items.length });
      continue;
    }
    reportDeliverProgress('census cell', index, total, cellId);
    const locker = await ensurePlatformLocker(sdk, { name: cellName, seedSuffix: cellId });
    let itemCount = 0;
    try {
      itemCount = await writeLockerItemsAndMaybePush(sdk, {
        gatewayUrl: options.gatewayUrl,
        pushFailures: options.pushFailures,
        locker,
        name: cellName,
        items,
      });
    } catch {
      continue;
    }
    summaries.push({ name: cellName, did: locker.did, itemCount });
  }

  return { summaries };
}

async function publishGeorefCells(
  sdk: TrustbaseSDK,
  options: {
    dryRun: boolean;
    cellLimit?: number;
    cellIds?: string[];
    gatewayUrl?: string;
    pushFailures: { name: string; error?: string }[];
  }
): Promise<{ summaries: PublishLockerSummary[] }> {
  const cellIds = listGeorefCellIds({
    cellIds: options.cellIds,
    limit: options.cellLimit,
  });
  const summaries: PublishLockerSummary[] = [];
  const total = cellIds.length;

  for (let index = 0; index < cellIds.length; index++) {
    const cellId = cellIds[index]!;
    const cellName = georefCellLockerName(cellId);
    const items = georefCellItems(cellId);
    if (options.dryRun) {
      summaries.push({ name: cellName, itemCount: items.length });
      continue;
    }
    reportDeliverProgress('georef cell', index, total, cellId);
    const locker = await ensurePlatformLocker(sdk, { name: cellName, seedSuffix: cellId });
    let itemCount = 0;
    try {
      itemCount = await writeLockerItemsAndMaybePush(sdk, {
        gatewayUrl: options.gatewayUrl,
        pushFailures: options.pushFailures,
        locker,
        name: cellName,
        items,
      });
    } catch {
      continue;
    }
    summaries.push({ name: cellName, did: locker.did, itemCount });
  }

  return { summaries };
}

export async function publishPlatformLockers(
  options: PublishPlatformLockersOptions = {}
): Promise<PublishPlatformLockersResult> {
  const dryRun = options.dryRun === true;
  const targets = resolveTargets(options);
  assertBuildDirsExist({
    georef: targets.georef,
    demographics: targets.demographics || targets.markets || targets.states || targets.cells,
  });

  const shouldPush = shouldPushToGateway(options, dryRun);

  return withPublishSdk(async ({ sdk }) => {
    const lockers: PublishLockerSummary[] = [];
    const pushFailures: { name: string; error?: string }[] = [];

    let gatewayUrl: string | undefined;
    if (shouldPush) {
      const gatewayResolved = await resolvePublishGatewayUrlForPushAsync(options.gatewayUrl);
      gatewayUrl = gatewayResolved.url;
      const via = gatewayResolved.source === 'explicit' ? '' : ` (${gatewayResolved.source})`;
      console.error(`[deliver] rally gateway ${gatewayUrl}${via}`);
    }

    if (targets.venues) {
      const venues = await publishVenuesCatalog(sdk, {
        dryRun,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(venues.summary);
    }

    if (targets.venueBrands) {
      const { summaries } = await publishVenueBrands(sdk, {
        dryRun,
        brandLimit: options.brandLimit,
        brandSlugs: options.brandSlugs,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(...summaries);
    }

    if (targets.demographics) {
      const census = await publishCensusCatalog(sdk, {
        dryRun,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(census.summary);

      const manifest = await publishPlatformManifest(sdk, {
        dryRun,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(manifest.summary);
    }

    if (targets.georef) {
      if (options.resetGeoref === true) {
        const reset = await resetGeorefPlatformLockers(sdk);
        console.error(
          `[deliver] reset georef lockers removed=${reset.removed.length} absent=${reset.absent.length} errors=${reset.errors.length}`
        );
        if (reset.errors.length) {
          for (const err of reset.errors) {
            console.error(`[deliver] reset failed ${err.name}: ${err.error}`);
          }
        }
      }
      const georef = await publishGeorefCatalog(sdk, {
        dryRun,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
        skipTiles: options.skipTiles,
      });
      lockers.push(georef.summary);

      if (targets.georefRegions) {
        const regions = await publishGeorefRegions(sdk, {
          dryRun,
          gatewayUrl: shouldPush ? gatewayUrl : undefined,
          pushFailures,
          skipTiles: options.skipTiles,
        });
        lockers.push(...regions.summaries);
      }

      const crosswalks = await publishGeorefCrosswalks(sdk, {
        dryRun,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(crosswalks.summary);
    }

    if (targets.states) {
      const { summaries } = await publishPlatformStates(sdk, {
        dryRun,
        stateLimit: options.stateLimit,
        stateAbbrs: options.stateAbbrs,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(...summaries);
    }

    if (targets.markets) {
      const { summaries } = await publishCensusMarkets(sdk, {
        dryRun,
        marketLimit: options.marketLimit,
        marketSlugs: options.marketSlugs,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(...summaries);
    }

    if (targets.coverage) {
      const coverageCatalog = await publishCoverageCatalog(sdk, {
        dryRun,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(coverageCatalog.summary);
    }

    if (targets.coverageMarkets) {
      const { summaries } = await publishCoverageMarkets(sdk, {
        dryRun,
        marketLimit: options.marketLimit,
        marketSlugs: options.marketSlugs,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(...summaries);
    }

    if (targets.migration) {
      const migrationCatalog = await publishMigrationCatalog(sdk, {
        dryRun,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(migrationCatalog.summary);
    }

    if (targets.migrationRegions) {
      const { summaries } = await publishMigrationRegions(sdk, {
        dryRun,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(...summaries);
    }

    if (targets.weather) {
      const weatherCatalog = await publishWeatherCatalog(sdk, {
        dryRun,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(weatherCatalog.summary);
    }

    if (targets.weatherRegions) {
      const { summaries } = await publishWeatherRegions(sdk, {
        dryRun,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(...summaries);
    }

    if (targets.cells) {
      const { summaries } = await publishCensusCells(sdk, {
        dryRun,
        cellLimit: options.cellLimit,
        cellIds: options.cellIds,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(...summaries);
    }

    if (targets.georefCells) {
      const { summaries } = await publishGeorefCells(sdk, {
        dryRun,
        cellLimit: options.georefCellLimit ?? options.cellLimit,
        cellIds: options.georefCellIds ?? options.cellIds,
        gatewayUrl: shouldPush ? gatewayUrl : undefined,
        pushFailures,
      });
      lockers.push(...summaries);
    }

    if (shouldPush && pushFailures.length === 0) {
      stripAllPublishSyncCheckpoints();
      await ingestPublishedRegistryPackages(sdk, {
        lockers,
        gatewayUrl,
      });
    }

    return {
      dryRun,
      pushed: shouldPush,
      gatewayUrl: shouldPush ? gatewayUrl : undefined,
      lockers,
      pushFailures,
    };
  });
}
