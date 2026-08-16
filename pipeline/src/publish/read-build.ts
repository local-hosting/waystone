/**
 * Read platform-build `build/` artifacts for Trustbase locker publish.
 */

import * as fs from 'fs';
import * as path from 'path';
import { COVERAGE_BUILD, DEMOGRAPHICS_BUILD, GEOREF_BUILD, MIGRATION_BUILD, WEATHER_BUILD } from '../repo-paths.js';
import { readJson } from '../fs/io.js';
import {
  compactH3CellId,
  expandH3CellId,
  GEOREF_CELL_SHARD_CROSSWALKS,
  GEOREF_CROSSWALK_FILE_TO_KEY,
  GEOREF_GLOBAL_CROSSWALK_STEMS,
  PLATFORM_LOCKER_KEYS,
  censusStateLockerName,
  normalizeStateAbbr,
  encodeStateDemographicsEnvelope,
  encodePlatformPayloadEnvelope,
} from '../lockers/index.js';
import type { DemographicsCatalogV1, GeorefCatalog } from '../lockers/index.js';
import type { CoverageCatalogV1, CoverageDmaPayloadV1 } from '../lockers/types/coverage-catalog.js';
import type { MigrationCatalogV1, MigrationRegionPayloadV1, MigrationStateAttrsV1 } from '../lockers/types/migration-catalog.js';
import type { WeatherCatalogV1, WeatherRegionPayloadV1, WeatherStateAttrsV1 } from '../lockers/types/weather-catalog.js';
import { buildDmaMarketsIndex, georefDmaMarketsIndexItem } from '../georef/dma-markets-index.js';
import { buildH3RegionIndex, georefH3RegionIndexItem } from '../georef/h3-region-index.js';
import { buildPlatformManifestV1 } from './build-platform-manifest.js';
import {
  readPlacesDataBrandColors,
  readPlacesDataBrandLabels,
  readPlacesDataBrandsIndex,
  venuesBrandsBuildReady,
} from './places-data-brands.js';
import {
  readPlacesDataRatingsIndex,
  readPlacesDataServicesIndex,
} from './places-data-facets.js';
import {
  listVenueBrandSlugs,
  readPlacesDataVenueGeopoints,
  venuesGeopointsBuildReady,
} from './places-data-venues.js';
import type { VenuesCatalogV1 } from '../lockers/types/venues-catalog.js';

export type LockerItemEntry = { key: string; value: unknown };

export type CensusCellPayload = {
  cellId: string;
  resolution: number;
  zips: Record<string, Record<string, unknown>>;
};

export type CensusDmaPayload = {
  dmaSlug: string;
  resolution: number;
  cells: string[];
  zips: Record<string, Record<string, unknown>>;
};

export function assertBuildDirsExist(options: {
  georef: boolean;
  demographics: boolean;
}): void {
  if (options.georef && !fs.existsSync(GEOREF_BUILD)) {
    throw new Error(`Missing georef build at ${GEOREF_BUILD}. Run: yarn build:georef`);
  }
  if (options.demographics && !fs.existsSync(DEMOGRAPHICS_BUILD)) {
    throw new Error(
      `Missing demographics build at ${DEMOGRAPHICS_BUILD}. Run: yarn build:demographics`
    );
  }
}

/** Manifest only — crosswalks live in `geo-crosswalks` + per-cell shards. */


export function georefCatalogLockerItems(): LockerItemEntry[] {
  const items: LockerItemEntry[] = [georefCatalogItem()];
  try {
    const index = buildH3RegionIndex();
    items.push(georefH3RegionIndexItem(index));
    items.push(georefDmaMarketsIndexItem(buildDmaMarketsIndex()));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`georef H3 region index: ${message}. Run demographics build first.`);
  }
  return items;
}

export function georefCatalogItem(): LockerItemEntry {
  const catalog = readJson<GeorefCatalog>(path.join(GEOREF_BUILD, 'catalog.json'));
  return { key: PLATFORM_LOCKER_KEYS.georefCatalog, value: catalog };
}

export function georefGlobalCrosswalkItems(): LockerItemEntry[] {
  const crosswalksDir = path.join(GEOREF_BUILD, 'crosswalks');
  const items: LockerItemEntry[] = [];
  for (const stem of GEOREF_GLOBAL_CROSSWALK_STEMS) {
    const filePath = path.join(crosswalksDir, `${stem}.json`);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing georef crosswalk: ${filePath}`);
    }
    const itemKey = GEOREF_CROSSWALK_FILE_TO_KEY[stem];
    if (!itemKey) continue;
    items.push({ key: itemKey, value: readJson(filePath) });
  }
  return items;
}

function readH3R4Crosswalk(): Record<string, string[]> {
  return readJson<Record<string, string[]>>(
    path.join(GEOREF_BUILD, 'crosswalks/h3-r4-to-zips.json')
  );
}

export function listGeorefCellIds(options?: {
  cellIds?: string[];
  limit?: number;
}): string[] {
  const h3R4 = readH3R4Crosswalk();
  let ids =
    options?.cellIds?.map((id) => compactH3CellId(id)) ??
    Object.keys(h3R4).map((id) => compactH3CellId(id));

  ids = [...new Set(ids)].sort();
  if (options?.limit !== undefined && options.limit >= 0) {
    ids = ids.slice(0, options.limit);
  }
  return ids;
}

export function georefCellItems(compactCellId: string): LockerItemEntry[] {
  const compact = compactH3CellId(compactCellId);
  const full = expandH3CellId(compact);
  const h3R4 = readH3R4Crosswalk();
  const zips = h3R4[full];
  if (!zips) {
    throw new Error(`Missing h3-r4 crosswalk slice for cell ${compact} (${full})`);
  }

  const items: LockerItemEntry[] = [];
  for (const stem of GEOREF_CELL_SHARD_CROSSWALKS) {
    const itemKey = GEOREF_CROSSWALK_FILE_TO_KEY[stem];
    if (!itemKey) continue;
    items.push({
      key: itemKey,
      value: { [compact]: zips },
    });
  }
  return items;
}



export function platformManifestItem(): LockerItemEntry {
  return {
    key: PLATFORM_LOCKER_KEYS.platformManifest,
    value: buildPlatformManifestV1(),
  };
}

export function censusCatalogItem(): LockerItemEntry {
  const catalog = readJson<DemographicsCatalogV1>(
    path.join(DEMOGRAPHICS_BUILD, 'catalog.json')
  );
  return { key: PLATFORM_LOCKER_KEYS.censusCatalog, value: catalog };
}

function censusCellFilePath(compactCellId: string): string {
  const compact = compactH3CellId(compactCellId);
  const cellsDir = path.join(DEMOGRAPHICS_BUILD, 'cells');
  const compactPath = path.join(cellsDir, `${compact}.json`);
  if (fs.existsSync(compactPath)) {
    return compactPath;
  }
  const legacyPath = path.join(cellsDir, `${expandH3CellId(compact)}.json`);
  if (fs.existsSync(legacyPath)) {
    return legacyPath;
  }
  throw new Error(`Missing census cell build: ${compactPath}`);
}

export function listCensusCellIds(options?: {
  cellIds?: string[];
  limit?: number;
}): string[] {
  const cellsDir = path.join(DEMOGRAPHICS_BUILD, 'cells');
  let ids =
    options?.cellIds?.map((id) => compactH3CellId(id)) ??
    fs
      .readdirSync(cellsDir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => compactH3CellId(f.replace(/\.json$/, '')));

  ids = [...new Set(ids)].sort();
  if (options?.limit !== undefined && options.limit >= 0) {
    ids = ids.slice(0, options.limit);
  }
  return ids;
}

export function censusCellPayload(cellId: string): CensusCellPayload {
  const filePath = censusCellFilePath(cellId);
  const payload = readJson<CensusCellPayload>(filePath);
  return {
    ...payload,
    cellId: compactH3CellId(payload.cellId),
  };
}

export function censusCellItem(cellId: string): LockerItemEntry {
  const payload = censusCellPayload(cellId);
  return { key: PLATFORM_LOCKER_KEYS.censusZips, value: payload };
}

function censusDmaFilePath(dmaSlug: string): string {
  const slug = dmaSlug.trim().toLowerCase();
  const marketsDir = path.join(DEMOGRAPHICS_BUILD, 'markets');
  const filePath = path.join(marketsDir, `${slug}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing census DMA build: ${filePath}`);
  }
  return filePath;
}

export function listCensusDmaSlugs(options?: {
  marketSlugs?: string[];
  limit?: number;
}): string[] {
  const marketsDir = path.join(DEMOGRAPHICS_BUILD, 'markets');
  if (!fs.existsSync(marketsDir)) {
    throw new Error(
      `Missing demographics markets at ${marketsDir}. Run: yarn build:demographics`
    );
  }
  let slugs =
    options?.marketSlugs?.map((slug) => slug.trim().toLowerCase()) ??
    fs
      .readdirSync(marketsDir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => f.replace(/\.json$/, ''));

  slugs = [...new Set(slugs)].sort();
  if (options?.limit !== undefined && options.limit >= 0) {
    slugs = slugs.slice(0, options.limit);
  }
  return slugs;
}

export function censusDmaPayload(dmaSlug: string): CensusDmaPayload {
  const payload = readJson<CensusDmaPayload>(censusDmaFilePath(dmaSlug));
  return {
    ...payload,
    dmaSlug: payload.dmaSlug.trim().toLowerCase(),
    cells: payload.cells.map((cellId) => compactH3CellId(cellId)),
  };
}

export function censusDmaItem(dmaSlug: string): LockerItemEntry {
  const payload = censusDmaPayload(dmaSlug);
  return { key: PLATFORM_LOCKER_KEYS.censusDma, value: payload };
}


export function coverageBuildReady(): boolean {
  return fs.existsSync(path.join(COVERAGE_BUILD, 'catalog.json'));
}

export function coverageCatalogItem(): LockerItemEntry {
  const catalog = readJson<CoverageCatalogV1>(path.join(COVERAGE_BUILD, 'catalog.json'));
  return { key: PLATFORM_LOCKER_KEYS.coverageCatalog, value: catalog };
}

function coverageDmaFilePath(dmaSlug: string): string {
  const slug = dmaSlug.trim().toLowerCase();
  const filePath = path.join(COVERAGE_BUILD, 'markets', `${slug}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing coverage DMA build: ${filePath}`);
  }
  return filePath;
}

export function listCoverageDmaSlugs(options?: {
  marketSlugs?: string[];
  limit?: number;
}): string[] {
  const marketsDir = path.join(COVERAGE_BUILD, 'markets');
  if (!fs.existsSync(marketsDir)) {
    throw new Error(`Missing coverage markets at ${marketsDir}. Run: yarn build coverage`);
  }
  let slugs =
    options?.marketSlugs?.map(slug => slug.trim().toLowerCase()) ??
    fs
      .readdirSync(marketsDir)
      .filter(f => f.endsWith('.json'))
      .map(f => f.replace(/\.json$/, ''));

  slugs = [...new Set(slugs)].sort();
  if (options?.limit !== undefined && options.limit >= 0) {
    slugs = slugs.slice(0, options.limit);
  }
  return slugs;
}

export function coverageDmaPayload(dmaSlug: string): CoverageDmaPayloadV1 {
  const payload = readJson<CoverageDmaPayloadV1>(coverageDmaFilePath(dmaSlug));
  return {
    ...payload,
    dmaSlug: payload.dmaSlug.trim().toLowerCase(),
    cells: payload.cells.map(cellId => compactH3CellId(cellId)),
  };
}

export function coverageDmaItem(dmaSlug: string): LockerItemEntry {
  const payload = coverageDmaPayload(dmaSlug);
  return { key: PLATFORM_LOCKER_KEYS.coverageDma, value: payload };
}

export function migrationBuildReady(): boolean {
  return fs.existsSync(path.join(MIGRATION_BUILD, 'catalog.json'));
}

export function migrationCatalogItem(): LockerItemEntry {
  const catalog = readJson<MigrationCatalogV1>(path.join(MIGRATION_BUILD, 'catalog.json'));
  return { key: PLATFORM_LOCKER_KEYS.migrationCatalog, value: catalog };
}

function migrationRegionFilePath(regionId: string): string {
  const id = regionId.trim().toLowerCase();
  const filePath = path.join(MIGRATION_BUILD, 'regions', `${id}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing migration region build: ${filePath}`);
  }
  return filePath;
}

export function listMigrationRegionIds(options?: {
  regionIds?: string[];
  limit?: number;
}): string[] {
  const catalogPath = path.join(MIGRATION_BUILD, 'catalog.json');
  if (!fs.existsSync(catalogPath)) {
    throw new Error(`Missing migration catalog at ${catalogPath}. Run: yarn build migration`);
  }
  const catalog = readJson<MigrationCatalogV1>(catalogPath);
  let ids = options?.regionIds?.map(id => id.trim().toLowerCase()) ?? [...catalog.regionIds];
  ids = [...new Set(ids)].sort();
  if (options?.limit !== undefined && options.limit >= 0) {
    ids = ids.slice(0, options.limit);
  }
  return ids;
}

export function migrationRegionPayload(regionId: string): MigrationRegionPayloadV1 {
  return readJson<MigrationRegionPayloadV1>(migrationRegionFilePath(regionId));
}

export function migrationRegionItem(regionId: string): LockerItemEntry {
  const payload = migrationRegionPayload(regionId);
  return { key: PLATFORM_LOCKER_KEYS.migrationRegion, value: payload };
}

export function weatherBuildReady(): boolean {
  return fs.existsSync(path.join(WEATHER_BUILD, 'catalog.json'));
}

export function weatherCatalogItem(): LockerItemEntry {
  const catalog = readJson<WeatherCatalogV1>(path.join(WEATHER_BUILD, 'catalog.json'));
  return { key: PLATFORM_LOCKER_KEYS.weatherCatalog, value: catalog };
}

function weatherRegionFilePath(regionId: string): string {
  const id = regionId.trim().toLowerCase();
  const filePath = path.join(WEATHER_BUILD, 'regions', `${id}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing weather region build: ${filePath}`);
  }
  return filePath;
}

export function listWeatherRegionIds(options?: {
  regionIds?: string[];
  limit?: number;
}): string[] {
  const catalogPath = path.join(WEATHER_BUILD, 'catalog.json');
  if (!fs.existsSync(catalogPath)) {
    throw new Error(`Missing weather catalog at ${catalogPath}. Run: yarn build weather`);
  }
  const catalog = readJson<WeatherCatalogV1>(catalogPath);
  let ids = options?.regionIds?.map(id => id.trim().toLowerCase()) ?? [...catalog.regionIds];
  ids = [...new Set(ids)].sort();
  if (options?.limit !== undefined && options.limit >= 0) {
    ids = ids.slice(0, options.limit);
  }
  return ids;
}

export function weatherRegionPayload(regionId: string): WeatherRegionPayloadV1 {
  return readJson<WeatherRegionPayloadV1>(weatherRegionFilePath(regionId));
}

export function weatherRegionItem(regionId: string): LockerItemEntry {
  const payload = weatherRegionPayload(regionId);
  return { key: PLATFORM_LOCKER_KEYS.weatherRegion, value: payload };
}



export type CensusStatePayload = {
  state: string;
  zips: Record<string, Record<string, unknown>>;
};

function censusStateFilePath(stateAbbr: string): string {
  const st = normalizeStateAbbr(stateAbbr);
  const filePath = path.join(DEMOGRAPHICS_BUILD, 'states', `${st}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing census state build: ${filePath}`);
  }
  return filePath;
}

export function listCensusStateAbbrs(options?: {
  states?: string[];
  limit?: number;
}): string[] {
  const statesDir = path.join(DEMOGRAPHICS_BUILD, 'states');
  if (!fs.existsSync(statesDir)) {
    throw new Error(`Missing demographics states at ${statesDir}. Run: yarn geo build demographics`);
  }
  let states =
    options?.states?.map((st) => normalizeStateAbbr(st)) ??
    fs
      .readdirSync(statesDir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => f.replace(/\.json$/, ''));
  states = [...new Set(states)].sort();
  if (options?.limit !== undefined && options.limit >= 0) {
    states = states.slice(0, options.limit);
  }
  return states;
}

export function censusStatePayload(stateAbbr: string): CensusStatePayload {
  const payload = readJson<CensusStatePayload>(censusStateFilePath(stateAbbr));
  return { ...payload, state: normalizeStateAbbr(payload.state) };
}

export function censusStateItem(stateAbbr: string): LockerItemEntry {
  const payload = censusStatePayload(stateAbbr);
  const envelope = encodeStateDemographicsEnvelope(payload.state, payload.zips);
  return { key: PLATFORM_LOCKER_KEYS.censusState, value: envelope };
}

export function censusStateLockerLabel(stateAbbr: string): string {
  return censusStateLockerName(stateAbbr);
}


export { venuesBrandsBuildReady } from './places-data-brands.js';

export function venuesCatalogItem(): LockerItemEntry {
  const brands = readPlacesDataBrandsIndex();
  if (!brands) {
    throw new Error(
      'Missing places-data brands index — set PLACES_DATA_BUILD or run places-data build (build/public/brands/index.json)'
    );
  }
  const catalog: VenuesCatalogV1 = {
    packageId: 'venues-conus',
    version: 1,
    description: 'Competitive retail brand facet index (venue slugs per brand)',
    lockerKeys: {
      catalog: PLATFORM_LOCKER_KEYS.venuesCatalog,
      brands: PLATFORM_LOCKER_KEYS.platformRefBrands,
      colors: PLATFORM_LOCKER_KEYS.platformRefBrandsColors,
      labels: PLATFORM_LOCKER_KEYS.platformRefBrandsLabels,
      services: PLATFORM_LOCKER_KEYS.platformRefServices,
      ratings: PLATFORM_LOCKER_KEYS.platformRefRatings,
      geopoints: PLATFORM_LOCKER_KEYS.platformRefVenues,
    },
    brandCount: Object.keys(brands).length,
  };
  return { key: PLATFORM_LOCKER_KEYS.venuesCatalog, value: catalog };
}

export function venuesCatalogLockerItems(): LockerItemEntry[] {
  const brands = readPlacesDataBrandsIndex();
  if (!brands) {
    throw new Error(
      'Missing places-data brands index — set PLACES_DATA_BUILD or run places-data build (build/public/brands/index.json)'
    );
  }
  const items: LockerItemEntry[] = [
    venuesCatalogItem(),
    { key: PLATFORM_LOCKER_KEYS.platformRefBrands, value: brands },
  ];
  const colors = readPlacesDataBrandColors();
  if (colors) {
    items.push({ key: PLATFORM_LOCKER_KEYS.platformRefBrandsColors, value: colors });
  }
  const labels = readPlacesDataBrandLabels();
  if (labels) {
    items.push({ key: PLATFORM_LOCKER_KEYS.platformRefBrandsLabels, value: labels });
  }
  const services = readPlacesDataServicesIndex();
  if (services) {
    items.push({ key: PLATFORM_LOCKER_KEYS.platformRefServices, value: services });
  }
  const ratings = readPlacesDataRatingsIndex();
  if (ratings) {
    items.push({ key: PLATFORM_LOCKER_KEYS.platformRefRatings, value: ratings });
  }
  return items;
}

export { venuesGeopointsBuildReady } from './places-data-venues.js';

export function venuesBrandItem(brandSlug: string): LockerItemEntry {
  const payload = readPlacesDataVenueGeopoints(brandSlug);
  if (!payload) {
    throw new Error(
      `Missing places-data venue geopoints for brand ${brandSlug} — run places-data build`
    );
  }
  return { key: PLATFORM_LOCKER_KEYS.platformRefVenues, value: payload };
}

export function listVenueBrandSlugsForPublish(options?: {
  brandSlugs?: string[];
  limit?: number;
}): string[] {
  return listVenueBrandSlugs(options);
}


function migrationStateFilePath(stateAbbr: string): string {
  const st = normalizeStateAbbr(stateAbbr);
  const filePath = path.join(MIGRATION_BUILD, 'states', `${st}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing migration state build: ${filePath}`);
  }
  return filePath;
}

export function listMigrationStateAbbrs(options?: {
  states?: string[];
  limit?: number;
}): string[] {
  const statesDir = path.join(MIGRATION_BUILD, 'states');
  if (!fs.existsSync(statesDir)) {
    throw new Error(`Missing migration states at ${statesDir}. Run: yarn geo build migration`);
  }
  let states =
    options?.states?.map((st) => normalizeStateAbbr(st)) ??
    fs.readdirSync(statesDir).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
  states = [...new Set(states)].sort();
  if (options?.limit !== undefined && options.limit >= 0) states = states.slice(0, options.limit);
  return states;
}

export function migrationStatePayload(stateAbbr: string): MigrationStateAttrsV1 {
  const payload = readJson<MigrationStateAttrsV1>(migrationStateFilePath(stateAbbr));
  return { ...payload, state: normalizeStateAbbr(payload.state) };
}

export function migrationStateItem(stateAbbr: string): LockerItemEntry {
  const payload = migrationStatePayload(stateAbbr);
  const envelope = encodePlatformPayloadEnvelope({
    format: 'json',
    regionId: payload.state,
    payload,
  });
  return { key: PLATFORM_LOCKER_KEYS.migrationState, value: envelope };
}

function weatherStateFilePath(stateAbbr: string): string {
  const st = normalizeStateAbbr(stateAbbr);
  const filePath = path.join(WEATHER_BUILD, 'states', `${st}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing weather state build: ${filePath}`);
  }
  return filePath;
}

export function listWeatherStateAbbrs(options?: {
  states?: string[];
  limit?: number;
}): string[] {
  const statesDir = path.join(WEATHER_BUILD, 'states');
  if (!fs.existsSync(statesDir)) {
    throw new Error(`Missing weather states at ${statesDir}. Run: yarn geo build weather`);
  }
  let states =
    options?.states?.map((st) => normalizeStateAbbr(st)) ??
    fs.readdirSync(statesDir).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
  states = [...new Set(states)].sort();
  if (options?.limit !== undefined && options.limit >= 0) states = states.slice(0, options.limit);
  return states;
}

export function weatherStatePayload(stateAbbr: string): WeatherStateAttrsV1 {
  const payload = readJson<WeatherStateAttrsV1>(weatherStateFilePath(stateAbbr));
  return { ...payload, state: normalizeStateAbbr(payload.state) };
}

export function weatherStateItem(stateAbbr: string): LockerItemEntry {
  const payload = weatherStatePayload(stateAbbr);
  const envelope = encodePlatformPayloadEnvelope({
    format: 'json',
    regionId: payload.state,
    payload,
  });
  return { key: PLATFORM_LOCKER_KEYS.weatherState, value: envelope };
}

export function platformStateLockerItems(
  stateAbbr: string,
  options?: { census?: boolean; migration?: boolean; weather?: boolean }
): LockerItemEntry[] {
  const st = normalizeStateAbbr(stateAbbr);
  const items: LockerItemEntry[] = [];
  if (options?.census !== false) items.push(censusStateItem(st));
  if (options?.migration) items.push(migrationStateItem(st));
  if (options?.weather) items.push(weatherStateItem(st));
  return items;
}

export function platformStateLockerLabel(stateAbbr: string): string {
  return censusStateLockerLabel(stateAbbr);
}
