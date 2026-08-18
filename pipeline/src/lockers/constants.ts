/**
 * Platform locker names and CRDT item keys.
 *
 * Names (e.g. `census-catalog`) are ledger labels for lookup — not filesystem aliases.
 */

import { canonicalDmaSlug } from '@doppler-group/fieldwise-shapes/client';
import { compactH3CellId } from '@doppler-group/geokit/h3';

/** Default platform locker generation — bump to rotate all platform locker DIDs (new gateway ownership). */
export const PLATFORM_PUBLISH_OWNER_SEED = 'corio-platform-owner-v2';

/** Previous generation (orphaned on gateway after operator loss). */
export const LEGACY_PLATFORM_PUBLISH_OWNER_SEED = 'corio-platform-owner-v1';

export function resolvePlatformPublishOwnerSeed(): string {
  return process.env.PLATFORM_PUBLISH_OWNER_SEED?.trim() || PLATFORM_PUBLISH_OWNER_SEED;
}

export const PLATFORM_GEOREF_CATALOG_NAME = 'geo-catalog';
export const PLATFORM_GEOREF_CROSSWALKS_NAME = 'geo-crosswalks';
export const PLATFORM_GEOREF_REGION_LOCKER_PREFIX = 'geo-region-';
export const PLATFORM_CENSUS_CATALOG_NAME = 'census-catalog';
export const PLATFORM_COVERAGE_CATALOG_NAME = 'coverage-catalog';
export const PLATFORM_MIGRATION_CATALOG_NAME = 'migration-catalog';
export const PLATFORM_WEATHER_CATALOG_NAME = 'weather-catalog';
export const PLATFORM_RATINGS_CATALOG_NAME = 'ratings-catalog';
export const PLATFORM_BEHAVIORAL_CATALOG_NAME = 'behavioral-catalog';
export const PLATFORM_WEATHER_FORECAST_CATALOG_NAME = 'weather-forecast-catalog';
export const PLATFORM_RATINGS_VENUE_LOCKER_PREFIX = 'ratings-';
export const PLATFORM_BEHAVIORAL_VENUE_LOCKER_PREFIX = 'behavioral-';
export const PLATFORM_WEATHER_FORECAST_CELL_PREFIX = 'weather-forecast-';

export const PLATFORM_VENUES_CATALOG_NAME = 'venues-catalog';
/** Per-brand labeled venue geopoints (`venues-{brandSlug}`). */
export const PLATFORM_VENUES_BRAND_LOCKER_PREFIX = 'venues-';
/** Public place geopoints by geotype (`places-{geotype}`). */
export const PLATFORM_PLACES_GEOTYPE_LOCKER_PREFIX = 'places-';
export const PLATFORM_MANIFEST_NAME = 'platform-manifest';
/** Composed map catalog + per-map platform shards (Fieldwise MCP). */
export const PLATFORM_MAPS_CATALOG_NAME = 'maps-catalog';
export const PLATFORM_MAPS_LOCKER_PREFIX = 'maps-';

/** H3 resolution for census cell lockers and Vortex `place` (aligned globally). */
export const PLATFORM_SYNC_RES = 2;

export const PLATFORM_CENSUS_CELL_NAME_PREFIX = 'census-';
export const PLATFORM_COVERAGE_CELL_NAME_PREFIX = 'coverage-';
export const PLATFORM_MIGRATION_REGION_LOCKER_PREFIX = 'migration-';
export const PLATFORM_WEATHER_REGION_LOCKER_PREFIX = 'weather-';
/** Primary demographics delivery unit — one locker per Nielsen DMA (`census-{dma-slug}`). */
export const PLATFORM_CENSUS_DMA_SEED_PREFIX = 'dma:';
/** US state platform lockers (`platform-{state}`). */
export const PLATFORM_STATE_LOCKER_PREFIX = 'platform-';
export const PLATFORM_CENSUS_STATE_SEED_PREFIX = 'state:';
/** Legacy r4 census cell lockers — opt-in publish / seed lookup. */
export const PLATFORM_CENSUS_CELL_NAME_PREFIX_LEGACY = 'census-r4-';

/** @deprecated Georef cell lockers retired — global crosswalks only; opt-in via --georef-cells. */
export const PLATFORM_GEOREF_CELL_NAME_PREFIX = 'geo-r4-';

/** @deprecated Pre-simplification names — seed lookup only (same DIDs). */
export const LEGACY_PLATFORM_GEOREF_CATALOG_NAME = 'fw-georef-catalog';
/** @deprecated Pre-simplification names — seed lookup only. */
export const LEGACY_PLATFORM_GEOREF_CROSSWALKS_NAME = 'fw-georef-crosswalks';
/** @deprecated Pre-simplification names — seed lookup only. */
export const LEGACY_PLATFORM_CENSUS_CATALOG_NAME = 'fw-census-catalog';
/** @deprecated Fieldwise H3-era manifest locker name — seed lookup only. */
export const LEGACY_PLATFORM_MANIFEST_NAME = 'fw-platform-manifest';
/** @deprecated Pre-simplification cell prefix — seed lookup only. */
export const LEGACY_CENSUS_CELL_PREFIXES = [
  'fw-census-h3-5-',
  'fw-census-h3-4-',
] as const;
/** @deprecated Pre-simplification cell prefix — seed lookup only. */
export const LEGACY_GEOREF_CELL_PREFIX = 'fw-georef-h3-4-';

/** Vortex pairing lobby codes for Doppler platform broadcast. */
export const PLATFORM_VORTEX_CODES = {
  platform: 'DOPPLER-PLATFORM',
  census: 'DOPPLER-CENSUS',
} as const;

/** @deprecated Use `*_NAME` — Fieldwise compat */
export const PLATFORM_GEOREF_CATALOG_ALIAS = PLATFORM_GEOREF_CATALOG_NAME;
/** @deprecated Use `*_NAME` — Fieldwise compat */
export const PLATFORM_CENSUS_CATALOG_ALIAS = PLATFORM_CENSUS_CATALOG_NAME;
/** @deprecated Use `*_NAME` — Fieldwise compat */
export const PLATFORM_VENUES_CATALOG_ALIAS = PLATFORM_VENUES_CATALOG_NAME;
/** @deprecated Use `*_NAME` — Fieldwise compat */
export const PLATFORM_CENSUS_CELL_ALIAS_PREFIX = PLATFORM_CENSUS_CELL_NAME_PREFIX;

/** @deprecated Georef cell shards retired — kept for read-build compat. */
export const GEOREF_CELL_SHARD_CROSSWALKS = ['h3-r4-to-zips'] as const;

/** Crosswalk JSON stems published once in `geo-crosswalks`. */
export const PLATFORM_GEOREF_CROSSWALK_SHARD_PREFIX = 'geo-crosswalk-';

export function georefCrosswalkShardLockerName(stem: string, part?: number): string {
  const base = `${PLATFORM_GEOREF_CROSSWALK_SHARD_PREFIX}${stem}`;
  return part === undefined ? base : `${base}--part-${part}`;
}

export const GEOREF_GLOBAL_CROSSWALK_STEMS = [
  'h3-r5-to-zips',
  'zip-to-h3-r5',
  'dma-to-counties',
  'county-to-dma',
  'dma-region',
  'place-to-dma',
] as const;

/** Stable seed suffix per catalog locker (deterministic DID across publish + Fieldwise). */
export const PLATFORM_SEED_SUFFIX = {
  georefCatalog: 'georef',
  georefCrosswalks: 'georef-crosswalks',
  georefRegion: 'region',
  censusCatalog: 'census',
  coverageCatalog: 'coverage',
  migrationCatalog: 'migration',
  weatherCatalog: 'weather',
  platformManifest: 'manifest',
  venuesCatalog: 'venues',
  mapsCatalog: 'maps',
} as const;
export function platformSeed(seedSuffix: string): string {
  return `${resolvePlatformPublishOwnerSeed()}:${seedSuffix}`;
}

export function normalizeDmaSlug(dmaSlug: string): string {
  return canonicalDmaSlug(String(dmaSlug))
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}


export function normalizeStateAbbr(state: string): string {
  return String(state).trim().toLowerCase();
}

export function platformStateLockerName(stateAbbr: string): string {
  return censusStateLockerName(stateAbbr);
}

export function censusStateLockerName(stateAbbr: string): string {
  return `${PLATFORM_STATE_LOCKER_PREFIX}${normalizeStateAbbr(stateAbbr)}`;
}

export function isCensusStateLockerName(name: string): boolean {
  if (!name.startsWith(PLATFORM_STATE_LOCKER_PREFIX)) return false;
  const suffix = name.slice(PLATFORM_STATE_LOCKER_PREFIX.length);
  return suffix.length === 2 || suffix.length === 3;
}

export function censusDmaLockerName(dmaSlug: string): string {
  return `${PLATFORM_CENSUS_CELL_NAME_PREFIX}${normalizeDmaSlug(dmaSlug)}`;
}

export function coverageDmaLockerName(dmaSlug: string): string {
  return `${PLATFORM_COVERAGE_CELL_NAME_PREFIX}${normalizeDmaSlug(dmaSlug)}`;
}

export function migrationRegionLockerName(regionId: string): string {
  return `${PLATFORM_MIGRATION_REGION_LOCKER_PREFIX}${regionId.trim().toLowerCase()}`;
}

export function weatherRegionLockerName(regionId: string): string {
  return `${PLATFORM_WEATHER_REGION_LOCKER_PREFIX}${regionId.trim().toLowerCase()}`;
}


export function placesGeotypeLockerName(geotype: string): string {
  const slug = geotype.trim().toLowerCase().replace(/\s+/g, '_');
  return `${PLATFORM_PLACES_GEOTYPE_LOCKER_PREFIX}${slug}`;
}

export function placesGeotypeSeedSuffix(geotype: string): string {
  return `places-geotype:${geotype.trim().toLowerCase()}`;
}

export function venuesBrandLockerName(brandSlug: string): string {
  return `${PLATFORM_VENUES_BRAND_LOCKER_PREFIX}${brandSlug.trim().toLowerCase()}`;
}

export function isVenuesBrandLockerName(name: string): boolean {
  return (
    name.startsWith(PLATFORM_VENUES_BRAND_LOCKER_PREFIX) &&
    name.length > PLATFORM_VENUES_BRAND_LOCKER_PREFIX.length &&
    name !== PLATFORM_VENUES_CATALOG_NAME
  );
}

export function venuesBrandSeedSuffix(brandSlug: string): string {
  return `venues-brand:${brandSlug.trim().toLowerCase()}`;
}

export function normalizeCorioMapId(mapId: string): string {
  return mapId.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
}

export function corioMapLockerName(mapId: string): string {
  return `${PLATFORM_MAPS_LOCKER_PREFIX}${normalizeCorioMapId(mapId)}`;
}

export function corioMapSeedSuffix(mapId: string): string {
  return `map:${normalizeCorioMapId(mapId)}`;
}

export function isCorioMapLockerName(name: string): boolean {
  return (
    name.startsWith(PLATFORM_MAPS_LOCKER_PREFIX) &&
    name.length > PLATFORM_MAPS_LOCKER_PREFIX.length &&
    name !== PLATFORM_MAPS_CATALOG_NAME
  );
}

export function isMigrationRegionLockerName(name: string): boolean {
  return (
    name.startsWith(PLATFORM_MIGRATION_REGION_LOCKER_PREFIX) &&
    name.length > PLATFORM_MIGRATION_REGION_LOCKER_PREFIX.length &&
    name !== PLATFORM_MIGRATION_CATALOG_NAME
  );
}

export function isWeatherRegionLockerName(name: string): boolean {
  return (
    name.startsWith(PLATFORM_WEATHER_REGION_LOCKER_PREFIX) &&
    name.length > PLATFORM_WEATHER_REGION_LOCKER_PREFIX.length &&
    name !== PLATFORM_WEATHER_CATALOG_NAME
  );
}

export function censusCellLockerName(cellId: string): string {
  return `${PLATFORM_CENSUS_CELL_NAME_PREFIX}${compactH3CellId(cellId)}`;
}

export function isCensusDmaLockerName(name: string): boolean {
  if (
    name === PLATFORM_CENSUS_CATALOG_NAME ||
    name === LEGACY_PLATFORM_CENSUS_CATALOG_NAME
  ) {
    return false;
  }
  if (!name.startsWith(PLATFORM_CENSUS_CELL_NAME_PREFIX)) {
    return false;
  }
  const suffix = name.slice(PLATFORM_CENSUS_CELL_NAME_PREFIX.length);
  return suffix.length > 0 && suffix.includes('-');
}

export function georefCellLockerName(cellId: string): string {
  return `${PLATFORM_GEOREF_CELL_NAME_PREFIX}${compactH3CellId(cellId)}`;
}

function seedSuffixFromCellPrefix(name: string, prefix: string): string {
  return compactH3CellId(name.slice(prefix.length));
}

export function isCensusCellLockerName(name: string): boolean {
  if (
    name === PLATFORM_CENSUS_CATALOG_NAME ||
    name === LEGACY_PLATFORM_CENSUS_CATALOG_NAME
  ) {
    return false;
  }
  if (name.startsWith(PLATFORM_CENSUS_CELL_NAME_PREFIX)) {
    const suffix = name.slice(PLATFORM_CENSUS_CELL_NAME_PREFIX.length);
    return suffix.length > 0 && !suffix.includes('-');
  }
  if (name.startsWith(PLATFORM_CENSUS_CELL_NAME_PREFIX_LEGACY)) {
    return name.length > PLATFORM_CENSUS_CELL_NAME_PREFIX_LEGACY.length;
  }
  return LEGACY_CENSUS_CELL_PREFIXES.some((p) => name.startsWith(p));
}

export function isGeorefCellLockerName(name: string): boolean {
  if (name.startsWith(PLATFORM_GEOREF_CELL_NAME_PREFIX)) {
    return name.length > PLATFORM_GEOREF_CELL_NAME_PREFIX.length;
  }
  return name.startsWith(LEGACY_GEOREF_CELL_PREFIX);
}

export function seedSuffixForPlatformName(name: string): string | undefined {
  if (
    name === PLATFORM_GEOREF_CATALOG_NAME ||
    name === LEGACY_PLATFORM_GEOREF_CATALOG_NAME
  ) {
    return PLATFORM_SEED_SUFFIX.georefCatalog;
  }
  if (
    name === PLATFORM_GEOREF_CROSSWALKS_NAME ||
    name === LEGACY_PLATFORM_GEOREF_CROSSWALKS_NAME
  ) {
    return PLATFORM_SEED_SUFFIX.georefCrosswalks;
  }

  if (name === PLATFORM_MIGRATION_CATALOG_NAME) {
    return PLATFORM_SEED_SUFFIX.migrationCatalog;
  }
  if (name === PLATFORM_WEATHER_CATALOG_NAME) {
    return PLATFORM_SEED_SUFFIX.weatherCatalog;
  }
  if (name === PLATFORM_VENUES_CATALOG_NAME) {
    return PLATFORM_SEED_SUFFIX.venuesCatalog;
  }
  if (name === PLATFORM_MAPS_CATALOG_NAME) {
    return PLATFORM_SEED_SUFFIX.mapsCatalog;
  }
  if (isCorioMapLockerName(name)) {
    return corioMapSeedSuffix(name.slice(PLATFORM_MAPS_LOCKER_PREFIX.length));
  }
  if (
    name === PLATFORM_CENSUS_CATALOG_NAME ||
    name === LEGACY_PLATFORM_CENSUS_CATALOG_NAME
  ) {
    return PLATFORM_SEED_SUFFIX.censusCatalog;
  }
  if (
    name === PLATFORM_MANIFEST_NAME ||
    name === LEGACY_PLATFORM_MANIFEST_NAME
  ) {
    return PLATFORM_SEED_SUFFIX.platformManifest;
  }
  if (name.startsWith(PLATFORM_CENSUS_CELL_NAME_PREFIX_LEGACY)) {
    return seedSuffixFromCellPrefix(name, PLATFORM_CENSUS_CELL_NAME_PREFIX_LEGACY);
  }
  for (const prefix of LEGACY_CENSUS_CELL_PREFIXES) {
    if (name.startsWith(prefix)) {
      return seedSuffixFromCellPrefix(name, prefix);
    }
  }
  if (name.startsWith(PLATFORM_CENSUS_CELL_NAME_PREFIX)) {
    const suffix = name.slice(PLATFORM_CENSUS_CELL_NAME_PREFIX.length);
    if (suffix.includes('-')) {
      return `${PLATFORM_CENSUS_DMA_SEED_PREFIX}${suffix}`;
    }
    return seedSuffixFromCellPrefix(name, PLATFORM_CENSUS_CELL_NAME_PREFIX);
  }
  if (isMigrationRegionLockerName(name)) {
    return `migration-region:${name.slice(PLATFORM_MIGRATION_REGION_LOCKER_PREFIX.length)}`;
  }
  if (isWeatherRegionLockerName(name)) {
    return `weather-region:${name.slice(PLATFORM_WEATHER_REGION_LOCKER_PREFIX.length)}`;
  }
  if (isGeorefRegionLockerName(name)) {
    return georefRegionSeedSuffix(name.slice(PLATFORM_GEOREF_REGION_LOCKER_PREFIX.length));
  }
  if (name.startsWith(PLATFORM_GEOREF_CELL_NAME_PREFIX)) {
    return seedSuffixFromCellPrefix(name, PLATFORM_GEOREF_CELL_NAME_PREFIX);
  }
  if (name.startsWith(LEGACY_GEOREF_CELL_PREFIX)) {
    return seedSuffixFromCellPrefix(name, LEGACY_GEOREF_CELL_PREFIX);
  }
  return undefined;
}

/** Layer path for DMA PMTiles byte shards on `geo-region-{id}` locker. */
export const GEOREF_DMA_PMTILES_PART_LAYER = 'dma/pmtiles/part' as const;

/** Geo shape item keys (DMA PMTiles parts, regions). County shapes remain on Globe CDN. */
export function georefShapeLockerKey(layerPath: string): string {
  return `georef.shape.${layerPath.replace(/\//g, '.')}`;
}

export function georefDmaPmtilesPartKey(index: number): string {
  return georefShapeLockerKey(`${GEOREF_DMA_PMTILES_PART_LAYER}/${index}`);
}

export function georefRegionLockerName(regionId: string): string {
  return `${PLATFORM_GEOREF_REGION_LOCKER_PREFIX}${regionId.trim().toLowerCase()}`;
}

export function georefRegionSeedSuffix(regionId: string): string {
  return `${PLATFORM_SEED_SUFFIX.georefRegion}:${regionId.trim().toLowerCase()}`;
}

export function isGeorefRegionLockerName(name: string): boolean {
  return name.startsWith(PLATFORM_GEOREF_REGION_LOCKER_PREFIX) &&
    name.length > PLATFORM_GEOREF_REGION_LOCKER_PREFIX.length;
}

export const PLATFORM_LOCKER_KEYS = {
  georefCatalog: 'georef.catalog.v1',
  georefCrosswalkH3R5ToZips: 'georef.crosswalk.h3-r5-to-zips',
  georefCrosswalkZipToH3R5: 'georef.crosswalk.zip-to-h3-r5',
  georefCrosswalkH3R4ToZips: 'georef.crosswalk.h3-r4-to-zips',
  georefCrosswalkDmaToCounties: 'georef.crosswalk.dma-to-counties',
  georefCrosswalkCountyToDma: 'georef.crosswalk.county-to-dma',
  georefCrosswalkDmaRegion: 'georef.crosswalk.dma-region',
  georefCrosswalkPlaceToDma: 'georef.crosswalk.place-to-dma',
  georefCrosswalksManifest: 'georef.crosswalks.manifest.v1',
  georefDmaPmtiles: 'georef.shape.dma.pmtiles',
  georefH3RegionIndex: 'georef.index.h3-r5-region',
  georefDmaMarketsIndex: 'georef.index.dma-markets.v1',
  censusCatalog: 'census.catalog.v1',
  platformManifest: 'platform.manifest.v1',
  /** Primary DMA bundle payload (`census-{dma-slug}` lockers). */
  censusDma: 'census.dma.v1',
  /** Protobuf+gzip state payload (`platform-{state}` lockers). */
  censusState: 'census.state.v1',
  /** Legacy per-H3 cell payload (`census-{cellId}` lockers). */
  censusZips: 'census.zips',
  coverageCatalog: 'coverage.catalog.v1',
  coverageDma: 'coverage.dma.v1',
  migrationCatalog: 'migration.catalog.v1',
  migrationRegion: 'migration.region.v1',
  migrationState: 'migration.state.v1',
  weatherCatalog: 'weather.catalog.v1',
  weatherRegion: 'weather.region.v1',
  weatherState: 'weather.state.v1',
  venuesCatalog: 'venues.catalog.v1',
  platformRefBrands: 'platform.ref.brands',
  platformRefBrandsColors: 'platform.ref.brands.colors',
  platformRefBrandsLabels: 'platform.ref.brands.labels',
  platformRefServices: 'platform.ref.services',
  platformRefRatings: 'platform.ref.ratings',
  platformRefVenues: 'platform.ref.venues',
  platformRefPlaces: 'platform.ref.places',
  platformRefPlacesGeotypes: 'platform.ref.places.geotypes',
  mapsCatalog: 'maps.catalog.v1',
  mapsMeta: 'maps.meta.v1',
  mapsPayload: 'maps.payload.v1',
  mapsRoute: 'maps.route.v1',
} as const;

/** Account locker rollup keys (tenant compose). */
export const ACCOUNT_LOCKER_KEYS = {
  profile: 'account.profile',
  rollupCohortsIndex: 'rollup.cohorts.index',
  rollupSegmentsIndex: 'rollup.segments.index',
} as const;

export const GEOREF_CROSSWALK_FILE_TO_KEY: Record<string, string> = {
  'h3-r5-to-zips': PLATFORM_LOCKER_KEYS.georefCrosswalkH3R5ToZips,
  'zip-to-h3-r5': PLATFORM_LOCKER_KEYS.georefCrosswalkZipToH3R5,
  'h3-r4-to-zips': PLATFORM_LOCKER_KEYS.georefCrosswalkH3R4ToZips,
  'dma-to-counties': PLATFORM_LOCKER_KEYS.georefCrosswalkDmaToCounties,
  'county-to-dma': PLATFORM_LOCKER_KEYS.georefCrosswalkCountyToDma,
  'dma-region': PLATFORM_LOCKER_KEYS.georefCrosswalkDmaRegion,
  'place-to-dma': PLATFORM_LOCKER_KEYS.georefCrosswalkPlaceToDma,
};
