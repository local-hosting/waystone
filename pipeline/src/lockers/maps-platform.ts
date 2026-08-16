/**
 * Doppler composed maps — platform locker publish, catalog index, Vortex invite registration.
 */

import type { TrustbaseSDK } from '@trustbase/sdk';
import type { Locker } from '@trustbase/sdk';
import {
  PLATFORM_LOCKER_KEYS,
  PLATFORM_MAPS_CATALOG_NAME,
  PLATFORM_SEED_SUFFIX,
  corioMapLockerName,
  corioMapSeedSuffix,
  normalizeCorioMapId,
} from './constants.js';
import type {
  CorioMapMetaV1,
  CorioMapV1,
  MapAccessTier,
  MapsCatalogEntryV1,
  MapsCatalogV1,
} from './types/doppler-map-v1.js';
import {
  ensurePlatformLocker,
  identityFromPlatformSeed,
} from '../publish/platform-locker.js';
import { applyItemsToLocker } from '../publish/locker-writer.js';
import { platformSeedEntropy } from './platform-seed-entropy.js';

export {
  buildCorioMapV1,
  generateInviteCode,
  newCorioMapId,
  normalizeMapStops,
  type MapStopInput,
} from './doppler-map-helpers.js';

export type PublishCorioMapResult = {
  mapId: string;
  inviteCode: string;
  lockerDid: string;
  title: string;
  stopCount: number;
  accessTier: MapAccessTier;
};

function emptyMapsCatalog(): MapsCatalogV1 {
  return {
    packageId: 'maps-platform',
    version: 1,
    description: 'Doppler composed maps — invite code resolves to map shard locker',
    lockerKeys: {
      catalog: PLATFORM_LOCKER_KEYS.mapsCatalog,
      meta: PLATFORM_LOCKER_KEYS.mapsMeta,
      payload: PLATFORM_LOCKER_KEYS.mapsPayload,
      route: PLATFORM_LOCKER_KEYS.mapsRoute,
    },
    entries: [],
  };
}

export async function ensureMapsCatalogLocker(sdk: TrustbaseSDK): Promise<Locker> {
  return ensurePlatformLocker(sdk, {
    name: PLATFORM_MAPS_CATALOG_NAME,
    seedSuffix: PLATFORM_SEED_SUFFIX.mapsCatalog,
  });
}

export async function ensureCorioMapShardLocker(sdk: TrustbaseSDK, mapId: string): Promise<Locker> {
  const normalized = normalizeCorioMapId(mapId);
  return ensurePlatformLocker(sdk, {
    name: corioMapLockerName(normalized),
    seedSuffix: corioMapSeedSuffix(normalized),
  });
}

export function readMapsCatalog(locker: Locker): MapsCatalogV1 {
  const raw = locker.getItem(PLATFORM_LOCKER_KEYS.mapsCatalog);
  if (!raw || typeof raw !== 'object') {
    return emptyMapsCatalog();
  }
  const catalog = raw as MapsCatalogV1;
  if (catalog.packageId !== 'maps-platform' || !Array.isArray(catalog.entries)) {
    return emptyMapsCatalog();
  }
  return catalog;
}

export function readCorioMapFromLocker(locker: Locker): CorioMapV1 | null {
  const payload = locker.getItem(PLATFORM_LOCKER_KEYS.mapsPayload);
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const map = payload as CorioMapV1;
  if (map.schema !== 'corio.map.v1' || !map.mapId) {
    return null;
  }
  const route = locker.getItem(PLATFORM_LOCKER_KEYS.mapsRoute);
  if (route && typeof route === 'object') {
    return { ...map, route: route as CorioMapV1['route'] };
  }
  return map;
}

export function findCatalogEntry(
  catalog: MapsCatalogV1,
  opts: { mapId?: string; inviteCode?: string }
): MapsCatalogEntryV1 | undefined {
  const mapId = opts.mapId ? normalizeCorioMapId(opts.mapId) : undefined;
  const code = opts.inviteCode?.trim().toUpperCase();
  return catalog.entries.find((entry) => {
    if (mapId && normalizeCorioMapId(entry.mapId) === mapId) return true;
    if (code && entry.code.toUpperCase() === code) return true;
    return false;
  });
}

async function platformLockerCredentials(seedSuffix: string): Promise<{
  lockerDid: string;
  lockerPrivateKey: string;
}> {
  const { Mnemonic } = await import('@trustbase/core');
  const identity = await identityFromPlatformSeed(seedSuffix);
  const entropy = await platformSeedEntropy(seedSuffix);
  const mnemonic = await Mnemonic.fromEntropy(Buffer.from(entropy));
  return {
    lockerDid: identity.did,
    lockerPrivateKey: mnemonic.toString(),
  };
}

export function resolveVortexHostForMaps(): string | undefined {
  return (
    process.env.DOPPLER_VORTEX_HOST?.trim() ||
    process.env.VORTEX_HOST?.trim() ||
    process.env.FW_VORTEX_HOST?.trim() ||
    undefined
  );
}

export async function registerMapInviteCode(
  sdk: TrustbaseSDK,
  input: {
    map: CorioMapV1;
    inviteCode: string;
    accessTier: MapAccessTier;
    lockerDid: string;
  }
): Promise<void> {
  const host = resolveVortexHostForMaps();
  if (!host) {
    throw new Error(
      'Vortex host is not configured. Set DOPPLER_VORTEX_HOST, VORTEX_HOST, or FW_VORTEX_HOST to register invite codes.'
    );
  }

  await sdk.setup(['exchange']);
  const exchange = await sdk.exchange({ host });
  await exchange.authenticate();

  const seedSuffix = corioMapSeedSuffix(input.map.mapId);
  const credentials = await platformLockerCredentials(seedSuffix);
  const anchor = input.map.stops[0];
  const instantGrant = input.accessTier === 'view';

  await exchange.offerInvite({
    code: input.inviteCode,
    name: input.map.title,
    ...(anchor ? { place: `point:${anchor.lat},${anchor.lng}` } : {}),
    lockerDid: input.lockerDid || credentials.lockerDid,
    lockerPrivateKey: credentials.lockerPrivateKey,
    instantGrant,
    maxGrants: input.accessTier === 'edit' ? 50 : undefined,
  });
}

function upsertCatalogEntry(
  catalog: MapsCatalogV1,
  entry: MapsCatalogEntryV1
): MapsCatalogV1 {
  const entries = catalog.entries.filter(
    (row) => normalizeCorioMapId(row.mapId) !== normalizeCorioMapId(entry.mapId)
  );
  entries.push(entry);
  entries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return { ...catalog, entries };
}

export async function publishCorioMap(
  sdk: TrustbaseSDK,
  map: CorioMapV1,
  options?: {
    inviteCode?: string;
    accessTier?: MapAccessTier;
    registerInvite?: boolean;
  }
): Promise<PublishCorioMapResult> {
  const { generateInviteCode } = await import('./doppler-map-helpers.js');

  if (!map.title.trim()) {
    throw new Error('Map title is required');
  }
  if (map.stops.length === 0) {
    throw new Error('Map must include at least one stop');
  }

  const accessTier = options?.accessTier ?? 'view';
  const inviteCode = (options?.inviteCode ?? generateInviteCode()).trim().toUpperCase();
  const registerInvite = options?.registerInvite ?? false;

  const shard = await ensureCorioMapShardLocker(sdk, map.mapId);
  const lockerDid = shard.did ?? '';
  if (!lockerDid) {
    throw new Error('Map shard locker did is missing after ensurePlatformLocker');
  }

  const meta: CorioMapMetaV1 = {
    mapId: map.mapId,
    title: map.title,
    inviteCode,
    accessTier,
    version: 1,
    stopCount: map.stops.length,
    updatedAt: map.updatedAt,
    lockerDid,
  };

  const items: { key: string; value: unknown }[] = [
    { key: PLATFORM_LOCKER_KEYS.mapsMeta, value: meta },
    { key: PLATFORM_LOCKER_KEYS.mapsPayload, value: { ...map, route: undefined } },
  ];
  if (map.route) {
    items.push({ key: PLATFORM_LOCKER_KEYS.mapsRoute, value: map.route });
  }

  await applyItemsToLocker(shard, items, { dryRun: false });

  const catalogLocker = await ensureMapsCatalogLocker(sdk);
  const catalog = readMapsCatalog(catalogLocker);
  const nextCatalog = upsertCatalogEntry(catalog, {
    code: inviteCode,
    mapId: map.mapId,
    lockerDid,
    title: map.title,
    stopCount: map.stops.length,
    updatedAt: map.updatedAt,
    accessTier,
  });
  await applyItemsToLocker(
    catalogLocker,
    [{ key: PLATFORM_LOCKER_KEYS.mapsCatalog, value: nextCatalog }],
    { dryRun: false }
  );

  if (registerInvite) {
    await registerMapInviteCode(sdk, { map, inviteCode, accessTier, lockerDid });
  }

  return {
    mapId: map.mapId,
    inviteCode,
    lockerDid,
    title: map.title,
    stopCount: map.stops.length,
    accessTier,
  };
}

export async function loadCorioMapById(
  sdk: TrustbaseSDK,
  mapId: string
): Promise<CorioMapV1 | null> {
  const { openPlatformLocker } = await import('../publish/platform-locker.js');
  const normalized = normalizeCorioMapId(mapId);
  const locker = await openPlatformLocker(sdk, {
    name: corioMapLockerName(normalized),
    seedSuffix: corioMapSeedSuffix(normalized),
  });
  if (!locker) {
    return null;
  }
  return readCorioMapFromLocker(locker);
}

export async function resolveDopplerMapHandoff(
  sdk: TrustbaseSDK,
  opts: { mapId?: string; inviteCode?: string }
): Promise<PublishCorioMapResult | null> {
  const catalogLocker = await ensureMapsCatalogLocker(sdk);
  const catalog = readMapsCatalog(catalogLocker);
  const entry = findCatalogEntry(catalog, opts);
  if (!entry) {
    return null;
  }
  return {
    mapId: entry.mapId,
    inviteCode: entry.code,
    lockerDid: entry.lockerDid,
    title: entry.title,
    stopCount: entry.stopCount,
    accessTier: entry.accessTier,
  };
}

export function buildMapHandoffInstructions(result: PublishCorioMapResult): string {
  return (
    `Share invite code **${result.inviteCode}** for map "${result.title}" (${result.stopCount} stops). ` +
    'Recipient enters the code in Places to open the map. No app link is generated in this release.'
  );
}

export async function withCorioMapsSdk<T>(fn: (sdk: TrustbaseSDK) => Promise<T>): Promise<T> {
  const { withPublishSdk } = await import('../publish/sdk-session.js');
  return withPublishSdk(({ sdk }) => fn(sdk));
}
