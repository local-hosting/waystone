/**
 * Build platform.manifest.v1 from demographics + optional coverage catalogs.
 */

import * as fs from 'fs';
import * as path from 'path';
import { readJson } from '../fs/io.js';
import { buildH3ToDmaMap } from '../georef/h3-dma-index.js';
import { buildH3RegionIndex, type GeorefH3RegionIndex } from '../georef/h3-region-index.js';
import { normalizeDmaSlug, PLATFORM_LOCKER_KEYS } from '../lockers/constants.js';
import type { DemographicsCatalogV1 } from '../lockers/types/catalog.js';
import type { CoverageCatalogV1 } from '../lockers/types/coverage-catalog.js';
import type { MigrationCatalogV1 } from '../lockers/types/migration-catalog.js';
import type { WeatherCatalogV1 } from '../lockers/types/weather-catalog.js';
import type { PlatformBrandsIndex } from '../lockers/types/venues-catalog.js';
import type {
  PlatformManifestV1,
  PlatformRegionIndexEntry,
} from '../lockers/types/platform-manifest.js';
import { COVERAGE_BUILD, DEMOGRAPHICS_BUILD, MIGRATION_BUILD, WEATHER_BUILD } from '../repo-paths.js';
import { readPlacesDataBrandsIndex } from './places-data-brands.js';

const BASE_LAYERS: PlatformManifestV1['layers'] = [
  {
    layerId: 'demographics-conus',
    regionKind: 'admin1',
    lockerNamePattern: 'platform-{regionId}',
    payloadKey: 'census.state.v1',
    payloadFormat: 'protobuf',
    payloadCompression: 'gzip',
    schemaVersion: 1,
  },
  {
    layerId: 'geo-dma-conus',
    regionKind: 'admin1',
    lockerNamePattern: 'geo-region-{regionId}',
  },
];

function layerIdsForState(
  hasCoverage: boolean,
  migrationVintage?: string,
  weatherVintage?: string
): string[] {
  const ids = ['demographics-conus'];
  if (migrationVintage) ids.push(migrationVintage);
  if (weatherVintage) ids.push(weatherVintage);
  if (hasCoverage) ids.push('coverage-conus');
  return ids;
}

export function buildPlatformManifestV1FromSources(input: {
  censusCatalog: DemographicsCatalogV1;
  coverageCatalog?: CoverageCatalogV1 | null;
  migrationCatalog?: MigrationCatalogV1 | null;
  weatherCatalog?: WeatherCatalogV1 | null;
  h3Index?: GeorefH3RegionIndex | null;
  venuesBrands?: PlatformBrandsIndex | null;
}): PlatformManifestV1 {
  const {
    censusCatalog,
    coverageCatalog,
    migrationCatalog,
    weatherCatalog,
    h3Index,
    venuesBrands,
  } = input;
  const hasCoverage = Boolean(coverageCatalog?.marketCount);
  const marketCells = censusCatalog.marketCells ?? {};

  const deliveryUnit = censusCatalog.deliveryUnit ?? 'admin1';
  const regions: PlatformRegionIndexEntry[] =
    deliveryUnit === 'admin1' && censusCatalog.states?.length
      ? censusCatalog.states.map((state) => ({
          country: 'us',
          regionKind: 'admin1' as const,
          regionId: state,
          layerIds: layerIdsForState(hasCoverage, migrationCatalog?.vintage, weatherCatalog?.vintage),
        }))
      : Object.keys(marketCells).map((marketSlug) => {
          const slug = normalizeDmaSlug(marketSlug);
          return {
            country: 'us',
            regionKind: 'dma' as const,
            regionId: slug,
            marketSlug: slug,
            layerIds: layerIdsForState(hasCoverage, migrationCatalog?.vintage, weatherCatalog?.vintage),
          };
        });

  const h3ToDma = buildH3ToDmaMap(marketCells);

  const h3ToRegion = h3Index?.map
    ? Object.fromEntries(
        Object.entries(h3Index.map).map(([cell, regionId]) => [
          cell,
          {
            country: 'us',
            regionId: String(regionId),
            regionKind: 'admin1' as const,
          },
        ])
      )
    : undefined;

  const layers = [...BASE_LAYERS];
  if (hasCoverage && coverageCatalog) {
    layers.push({
      layerId: 'coverage-conus',
      vintage: coverageCatalog.vintage,
      regionKind: 'dma',
      lockerNamePattern: 'coverage-{regionId}',
    });
  }
  if (migrationCatalog?.states?.length || migrationCatalog?.regionCount) {
    layers.push({
      layerId: migrationCatalog.vintage,
      vintage: migrationCatalog.vintage,
      regionKind: 'admin1',
      lockerNamePattern: 'platform-{regionId}',
      payloadKey: 'migration.state.v1',
      payloadFormat: 'json',
      payloadCompression: 'gzip',
      schemaVersion: 1,
    });
  }
  if (weatherCatalog?.states?.length || weatherCatalog?.regionCount) {
    layers.push({
      layerId: weatherCatalog.vintage,
      vintage: weatherCatalog.vintage,
      regionKind: 'admin1',
      lockerNamePattern: 'platform-{regionId}',
      payloadKey: 'weather.state.v1',
      payloadFormat: 'json',
      payloadCompression: 'gzip',
      schemaVersion: 1,
    });
  }

  const brandSlugs = venuesBrands ? Object.keys(venuesBrands).sort() : [];
  if (brandSlugs.length) {
    layers.push({
      layerId: 'venues-conus',
      regionKind: 'brand',
      lockerNamePattern: 'venues-{regionId}',
      payloadKey: PLATFORM_LOCKER_KEYS.platformRefVenues,
      payloadFormat: 'json',
    });
  }

  const brandRegions: PlatformRegionIndexEntry[] = brandSlugs.map((brandSlug) => ({
    country: 'us',
    regionKind: 'brand' as const,
    regionId: brandSlug,
    layerIds: ['venues-conus'],
  }));

  return {
    packageId: censusCatalog.packageId ?? 'demographics-conus',
    version: censusCatalog.version ?? 1,
    layers,
    regions: [...regions, ...brandRegions],
    h3ToDma,
    ...(h3ToRegion ? { h3ToRegion } : {}),
  };
}

/** Read build artifacts and assemble the published platform manifest payload. */
export function buildPlatformManifestV1(): PlatformManifestV1 {
  const catalogPath = path.join(DEMOGRAPHICS_BUILD, 'catalog.json');
  if (!fs.existsSync(catalogPath)) {
    throw new Error(
      `Missing demographics catalog at ${catalogPath}. Run: yarn build:demographics`
    );
  }
  const censusCatalog = readJson<DemographicsCatalogV1>(catalogPath);

  let coverageCatalog: CoverageCatalogV1 | null = null;
  const coverageCatalogPath = path.join(COVERAGE_BUILD, 'catalog.json');
  if (fs.existsSync(coverageCatalogPath)) {
    coverageCatalog = readJson<CoverageCatalogV1>(coverageCatalogPath);
  }

  let migrationCatalog: MigrationCatalogV1 | null = null;
  const migrationCatalogPath = path.join(MIGRATION_BUILD, 'catalog.json');
  if (fs.existsSync(migrationCatalogPath)) {
    migrationCatalog = readJson<MigrationCatalogV1>(migrationCatalogPath);
  }

  let weatherCatalog: WeatherCatalogV1 | null = null;
  const weatherCatalogPath = path.join(WEATHER_BUILD, 'catalog.json');
  if (fs.existsSync(weatherCatalogPath)) {
    weatherCatalog = readJson<WeatherCatalogV1>(weatherCatalogPath);
  }

  let h3Index: GeorefH3RegionIndex | null = null;
  try {
    h3Index = buildH3RegionIndex();
  } catch {
    h3Index = null;
  }
  return buildPlatformManifestV1FromSources({
    censusCatalog,
    coverageCatalog,
    migrationCatalog,
    weatherCatalog,
    h3Index,
    venuesBrands: readPlacesDataBrandsIndex(),
  });
}
