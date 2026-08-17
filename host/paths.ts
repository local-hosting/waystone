/**
 * Globe CDN URL schema (./host/paths).
 */

import type { GlobeCdnCountry as GlobeCountry, GlobeCdnProvider as GlobeProvider } from './types/globe-cdn.js';
import { canadaAdminDivisionKind } from './client/canada-provinces.js';
import { compactH3CellId, expandH3CellId } from '@doppler-group/geokit/h3';
import { buildGlobeKvPath } from './edge/logical-routes.js';

export { canonicalVenueH3CellId } from './h3-cell-id.js';
export { compactH3CellId, expandH3CellId } from '@doppler-group/geokit/h3';

export const CDN_NAMESPACE = '/' as const;
export const GLOBE_DEFAULT_COUNTRY: GlobeCountry = 'us';

/** @deprecated Use CDN_NAMESPACE */
export const GLOBE_CDN_ROOT = CDN_NAMESPACE;

/** @deprecated DMA boundary geo is on geo-catalog / geo-region lockers — not Globe CDN. */
export const NIELSEN_DMA_PROVIDER: GlobeProvider = {
  id: 'dma',
  kind: 'market',
  label: 'DMA',
  basePath: 'markets/dma',
  indexUrl: '/markets/dma',
};

export function cdnUrl(...segments: string[]): string {
  return `/${segments.filter(Boolean).join('/')}`;
}

/** @deprecated Use cdnUrl */
export function globeUrl(...segments: string[]): string {
  return cdnUrl(...segments);
}

export function globeCountryUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY,
  ...segments: string[]
): string {
  return buildGlobeKvPath('country', country, ...segments);
}

/** @deprecated Use globeCountryUrl — country is the first KV pair (`country/{cc}`). */
export { buildGlobeKvPath };

/** Bulk county FeatureCollection — indexes layer, not a county shape shard. */
export function globeCountiesBulkUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return cdnUrl(country, 'indexes', 'counties.json');
}

/** @deprecated Use globeCountiesBulkUrl */
export function globeAdminCountiesAllUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountiesBulkUrl(country);
}

/** @deprecated County migration heatmap — use platform migration-{region} lockers. */

/** Bulk state FeatureCollection — dissolved from counties at CDN export. */
/** Per-state place FeatureCollection bulk load for map layers. */
/** Per-state place boundaries (`/us/state/{st}/cities`). */
export function globeStateCitiesBulkUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  if (country === 'ca') return globeCanadaAdminDivisionCitiesBulkUrl(state);
  return cdnUrl(country, 'state', state.toLowerCase(), 'cities');
}

/** State-scoped city browse page (`/us/state/{st}/city`). */
export function globeStateCityBrowseUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'state', state.toLowerCase(), 'city');
}

/** Place slug catalog JSON for one state (`/us/state/{st}/city/index.json`). */
export function globeStateCityCatalogUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  if (country === 'ca') return globeCanadaAdminDivisionCityCatalogUrl(state);
  return cdnUrl(country, 'state', state.toLowerCase(), 'city', 'index.json');
}

/** @deprecated Use globeStateCityCatalogUrl */
export function globeStateCitiesCatalogUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeStateCityCatalogUrl(state, country);
}

/** State-scoped county browse page (`/us/state/{st}/county`). */
export function globeStateCountyBrowseUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'state', state.toLowerCase(), 'county');
}

/** County FIPS catalog JSON for one state (`/us/state/{st}/county/index.json`). */
export function globeStateCountyCatalogUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return cdnUrl(country, 'state', state.toLowerCase(), 'county', 'index.json');
}

/** State-scoped ZIP browse page (`/us/state/{st}/zip`). */
export function globeStateZipBrowseUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'state', state.toLowerCase(), 'zip');
}

/** ZIP catalog JSON for one state (`/us/state/{st}/zip/index.json`). */
export function globeStateZipCatalogUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return cdnUrl(country, 'state', state.toLowerCase(), 'zip', 'index.json');
}

export function globeStatesBulkUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return cdnUrl(country, 'indexes', 'states.json');
}

/** Per-state dissolved boundary (`/us/state/{code}.json`). */
export function globeStateShapeUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  if (country === 'ca') return globeCanadaAdminDivisionShapeUrl(state);
  return globeCountryUrl(country, 'state', `${state.toLowerCase()}.json`);
}

/** Per-state county FeatureCollection for viewport map layers. */
export function globeStateCountiesShardUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return cdnUrl(country, 'state', state.toLowerCase(), 'counties.json');
}

/** H3 county cluster index for one resolution tier. */
export function globeCountyClusterIndexUrl(
  resolution: number,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return cdnUrl(country, 'county', 'clusters', `r${resolution}`, 'index.json');
}

/** H3 county FeatureCollection shard (`/us/county/clusters/r{res}/{cell}.json`). */
export function globeCountyClusterShardUrl(
  cellId: string,
  resolution: number,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const cell = cellId.trim().toLowerCase();
  return cdnUrl(country, 'county', 'clusters', `r${resolution}`, `${cell}.json`);
}
export function globeCountiesMigrationUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return cdnUrl(country, 'county', 'migration.json');
}

export function globeCountyShapeUrl(
  fips: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'county', fips);
}

export function globeZipShapeUrl(
  zip: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'zip', zip);
}

export function globeCanadaProvinceIndexUrl(): string {
  return globeCountryUrl('ca', 'layer', 'province');
}

export function globeCanadaTerritoryIndexUrl(): string {
  return globeCountryUrl('ca', 'layer', 'territory');
}

/** Canada admin division browse page (`/ca/province/{code}` or `/ca/territory/{code}`). */
export function globeCanadaAdminDivisionIndexUrl(code: string): string {
  const kind = canadaAdminDivisionKind(code);
  return globeCountryUrl('ca', kind, code.toLowerCase());
}

/** Canada dissolved boundary shard (`/ca/province/{code}.json` or `/ca/territory/{code}.json`). */
export function globeCanadaAdminDivisionShapeUrl(code: string): string {
  const kind = canadaAdminDivisionKind(code);
  return globeCountryUrl('ca', kind, `${code.toLowerCase()}.json`);
}

/** Canada subdivision browse page under one province or territory. */
export function globeCanadaAdminDivisionCityBrowseUrl(code: string): string {
  const kind = canadaAdminDivisionKind(code);
  return globeCountryUrl('ca', kind, code.toLowerCase(), 'city');
}

/** Canada subdivision catalog JSON for one province or territory. */
export function globeCanadaAdminDivisionCityCatalogUrl(code: string): string {
  const kind = canadaAdminDivisionKind(code);
  return cdnUrl('ca', kind, code.toLowerCase(), 'city', 'index.json');
}

/** Bulk subdivision FeatureCollection for one province or territory. */
export function globeCanadaAdminDivisionCitiesBulkUrl(code: string): string {
  const kind = canadaAdminDivisionKind(code);
  return cdnUrl('ca', kind, code.toLowerCase(), 'cities');
}

export function globeAdminStatesIndexUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'layer', 'state');
}

export function globeAdminStateIndexUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  if (country === 'ca') return globeCanadaAdminDivisionIndexUrl(state);
  return globeCountryUrl(country, 'state', state.toLowerCase());
}

export function globeAdminZipIndexUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'layer', 'zip');
}

export function globeAdminCitiesIndexUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'layer', 'city');
}

/** @deprecated Use globeStateCitiesCatalogUrl */
export function globeAdminStateCitiesIndexUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeStateCityBrowseUrl(state, country);
}

/** Canonical place browse/shape path (`/country/us/state/{st}/city/{slug}`). */
export function globePlaceShapeUrl(
  state: string,
  placeSlug: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const code = state.trim().toLowerCase();
  const slug = placeSlug.trim().toLowerCase();
  if (country === 'ca') {
    const kind = canadaAdminDivisionKind(code);
    return globeCountryUrl(country, kind, code, 'city', slug);
  }
  return globeCountryUrl(country, 'state', code, 'city', slug);
}

/** On-disk place shard (`/us/place/{st}/{slug}`). */
export function globePlaceStorageUrl(
  state: string,
  placeSlug: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return cdnUrl(country, 'place', state.toLowerCase(), placeSlug.toLowerCase());
}

/** Logical place id — loads per-place shard geometry. */
export function globeCityUrl(
  state: string,
  citySlug: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globePlaceShapeUrl(state, citySlug, country);
}

/** Top-level markets catalog (`/markets`). */
export function globeMarketsIndexUrl(
  _country?: GlobeCountry
): string {
  return cdnUrl('markets');
}

export function globeMarketUrl(
  provider: GlobeProvider,
  slug: string,
  _country?: GlobeCountry
): string {
  return cdnUrl(provider.basePath, slug.trim().toLowerCase());
}

export function globeMarketIndexUrl(
  provider: GlobeProvider,
  _country?: GlobeCountry
): string {
  return cdnUrl(provider.basePath);
}

/** Single DMA boundary (`/markets/dma/{slug}.json`). Extensionless `/markets/dma/{slug}` is for Globe browser UI. */
export function globeDmaMarketShapeUrl(
  slug: string,
  _country?: GlobeCountry
): string {
  return `${globeMarketUrl(NIELSEN_DMA_PROVIDER, slug.trim().toLowerCase())}.json`;
}

/** H3 r2 DMA cluster catalog (`/markets/dma/r2/index.json`). @deprecated Use regions. */
export function globeDmaR2IndexUrl(_country?: GlobeCountry): string {
  return cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'r2', 'index.json');
}

/** DMA polygons for one H3 r2 cell (`/markets/dma/r2/{cellId}.json`). @deprecated Use regions. */
export function globeDmaR2ClusterUrl(
  cellId: string,
  _country?: GlobeCountry
): string {
  const id = compactH3CellId(cellId);
  return cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'r2', `${id}.json`);
}

/** GEOREF_US_REGIONS DMA catalog (`/markets/dma/regions/index.json`). */
export function globeDmaRegionIndexUrl(_country?: GlobeCountry): string {
  return cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'regions', 'index.json');
}

/** DMA polygons for one macro-region (`/markets/dma/regions/{regionId}.json`). */
export function globeDmaRegionShardUrl(
  regionId: string,
  _country?: GlobeCountry
): string {
  const id = regionId.trim().toLowerCase();
  return cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'regions', `${id}.json`);
}


/** Platform H3 cell crosswalk catalog (`/cell/index.json`). */
export function globeCellIndexUrl(
  _country?: GlobeCountry
): string {
  return cdnUrl('cell');
}

/** Crosswalk shard at a resolution tier (`/cell/r2/{cellId}`, …). */
export function globeCellShardUrl(resolution: number, cellId: string): string {
  const id = cellId.trim().toLowerCase();
  return cdnUrl('cell', `r${resolution}`, id);
}

/** Unified H3 cell bundle — county, dma, … (`/cell/{cellId}.json`). */
export function globeCellBundleUrl(cellId: string): string {
  const id = cellId.trim().toLowerCase();
  return cdnUrl('cell', `${id}.json`);
}

/** Catalog for viewport cell layer bundles (`/cell/layers/index.json`). */
export function globeCellLayerCatalogUrl(): string {
  return cdnUrl('cell', 'layers', 'index.json');
}

/** Browse catalog for anonymous venue H3 cells by POI type. */
export function globeVenuesIndexUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'venues');
}

export function globeVenueGeopointsUrl(
  brand: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const slug = brand.trim().toLowerCase();
  return globeCountryUrl(country, 'venues', slug, 'index.json');
}

export function globeVenueTypesCatalogUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'venues', 'types', 'index.json');
}

/** Browse catalog for one POI type (H3 cell list). */
export function globeVenueTypeBrowseUrl(
  type: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const slug = type.trim().toLowerCase().replace(/\s+/g, '_');
  return globeCountryUrl(country, 'venues', 'types', slug);
}

/** Bulk H3 cell set for one POI type (map boot). */
export function globeVenueTypeCellsUrl(
  type: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const slug = type.trim().toLowerCase().replace(/\s+/g, '_');
  return globeCountryUrl(country, 'venues', 'types', slug, 'cells.json');
}

/** @deprecated Use globeVenueTypeCellsUrl */
export function globeVenueGeopointsByTypeUrl(
  type: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeVenueTypeCellsUrl(type, country);
}

/** Anonymous venue occupancy at one H3 cell (GeoJSON FC; expanded 15-char id in URL). */
export function globeVenueH3CellUrl(
  h3: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const cell = expandH3CellId(h3);
  return globeCountryUrl(country, 'venues', 'h3', `${cell}.json`);
}

/** Brand slice filtered to one type. */
export function globeVenueGeopointsBrandTypeUrl(
  brand: string,
  type: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const brandSlug = brand.trim().toLowerCase();
  const typeSlug = type.trim().toLowerCase().replace(/\s+/g, '_');
  return globeCountryUrl(
    country,
    'venues',
    brandSlug,
    'types',
    typeSlug,
    'index.json'
  );
}

export function globeAdminStateCityUrl(
  state: string,
  citySlug: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCityUrl(state, citySlug, country);
}

/** Join CDN origin (no trailing slash) with a globe path from cdnUrl helpers. */
export function resolveGlobeCdnUrl(baseUrl: string, path: string): string {
  const base = baseUrl.trim().replace(/\/$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}`;
}

export type GlobeCdnClient = {
  readonly baseUrl: string;
  countiesMigrationUrl(): string;
  countyShapeUrl(fips: string): string;
  statesBulkUrl(): string;
  /** ZCTA polygon shard (`/us/zip/{zip}`) — geometry + zip id only. */
  zipShapeUrl(zip: string): string;
  /** @deprecated Use zipShapeUrl — CDN no longer ships ACS attributes. */
  zipDemographicsUrl(zip: string): string;
  cellCrosswalkCatalogUrl(): string;
  cellShardUrl(resolution: number, cellId: string): string;
  cellBundleUrl(cellId: string): string;
  cellLayerCatalogUrl(): string;
  dmaMarketShapeUrl(slug: string): string;
  venuesIndexUrl(): string;
  venueGeopointsUrl(brand: string): string;
  venueTypesCatalogUrl(): string;
  venueTypeCellsUrl(type: string): string;
  venueH3CellUrl(h3: string): string;
  /** @deprecated */ venueGeopointsByTypeUrl(type: string): string;
  venueGeopointsBrandTypeUrl(brand: string, type: string): string;
};



/** Join a deployment origin with relative globe path helpers. */
export function countiesBulkUrl(baseUrl: string): string {
  return resolveGlobeCdnUrl(baseUrl, globeCountiesBulkUrl());
}

export function statesBulkUrl(baseUrl: string): string {
  return resolveGlobeCdnUrl(baseUrl, globeStatesBulkUrl());
}

export function countyShapeUrl(baseUrl: string, fips: string): string {
  return resolveGlobeCdnUrl(baseUrl, globeCountyShapeUrl(fips));
}

export function stateShapeUrl(baseUrl: string, state: string): string {
  return resolveGlobeCdnUrl(baseUrl, globeStateShapeUrl(state));
}

export function zipShapeUrl(baseUrl: string, zip: string): string {
  return resolveGlobeCdnUrl(baseUrl, globeZipShapeUrl(zip));
}

export function zipIndexUrl(baseUrl: string): string {
  return resolveGlobeCdnUrl(baseUrl, cdnUrl('us', 'zip', 'index.json'));
}

export function stateCitiesBulkUrl(
  baseUrl: string,
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return resolveGlobeCdnUrl(baseUrl, globeStateCitiesBulkUrl(state, country));
}

export function stateCitiesCatalogUrl(
  baseUrl: string,
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return resolveGlobeCdnUrl(baseUrl, globeStateCitiesCatalogUrl(state, country));
}

export function placeShapeUrl(
  baseUrl: string,
  state: string,
  placeSlug: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return resolveGlobeCdnUrl(baseUrl, globePlaceShapeUrl(state, placeSlug, country));
}

export function dmaMarketShapeUrl(baseUrl: string, slug: string): string {
  return resolveGlobeCdnUrl(baseUrl, globeDmaMarketShapeUrl(slug));
}

export function dmaMarketIndexUrl(baseUrl: string): string {
  return resolveGlobeCdnUrl(baseUrl, cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'index.json'));
}

export function dmaMarketBundleUrl(baseUrl: string): string {
  return resolveGlobeCdnUrl(baseUrl, cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'all.json'));
}

export function dmaRegionIndexUrl(baseUrl: string): string {
  return resolveGlobeCdnUrl(baseUrl, globeDmaRegionIndexUrl());
}

export function dmaRegionShardUrl(baseUrl: string, regionId: string): string {
  return resolveGlobeCdnUrl(baseUrl, globeDmaRegionShardUrl(regionId));
}

export function stateCountiesShardUrl(baseUrl: string, state: string): string {
  return resolveGlobeCdnUrl(baseUrl, globeStateCountiesShardUrl(state));
}

export function countyClusterIndexUrl(baseUrl: string, resolution = 2): string {
  return resolveGlobeCdnUrl(baseUrl, globeCountyClusterIndexUrl(resolution));
}

export function countyClusterShardUrl(baseUrl: string, cellId: string, resolution = 2): string {
  return resolveGlobeCdnUrl(baseUrl, globeCountyClusterShardUrl(cellId, resolution));
}

export const globeDmaMarketShapePath = globeDmaMarketShapeUrl;
export const globeDmaMarketIndexPath = () => cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'index.json');
export const globeDmaMarketBundlePath = () => cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'all.json');
export { globeDmaRegionIndexUrl as globeDmaRegionIndexPath, globeDmaRegionShardUrl as globeDmaRegionShardPath };


/** Resolve full CDN URLs from a deployment origin (e.g. https://mapto.link). */
export function createGlobeCdnClient(baseUrl: string): GlobeCdnClient {
  const base = baseUrl.trim().replace(/\/$/, '');
  return {
    baseUrl: base,
    countiesMigrationUrl: () =>
      resolveGlobeCdnUrl(base, globeCountiesMigrationUrl()),
    countyShapeUrl: (fips) =>
      resolveGlobeCdnUrl(base, globeCountyShapeUrl(fips)),
    statesBulkUrl: () =>
      resolveGlobeCdnUrl(base, globeStatesBulkUrl()),
    zipShapeUrl: (zip) => resolveGlobeCdnUrl(base, globeZipShapeUrl(zip)),
    zipDemographicsUrl: (zip) => resolveGlobeCdnUrl(base, globeZipShapeUrl(zip)),
    cellCrosswalkCatalogUrl: () => resolveGlobeCdnUrl(base, globeCellIndexUrl()),
    cellShardUrl: (resolution, cellId) =>
      resolveGlobeCdnUrl(base, globeCellShardUrl(resolution, cellId)),
    cellBundleUrl: (cellId) => resolveGlobeCdnUrl(base, globeCellBundleUrl(cellId)),
    cellLayerCatalogUrl: () => resolveGlobeCdnUrl(base, globeCellLayerCatalogUrl()),
    dmaMarketShapeUrl: (slug) =>
      resolveGlobeCdnUrl(base, globeDmaMarketShapeUrl(slug)),
    venuesIndexUrl: () => resolveGlobeCdnUrl(base, globeVenuesIndexUrl()),
    venueGeopointsUrl: (brand) =>
      resolveGlobeCdnUrl(base, globeVenueGeopointsUrl(brand)),
    venueTypesCatalogUrl: () =>
      resolveGlobeCdnUrl(base, globeVenueTypesCatalogUrl()),
    venueTypeCellsUrl: (type) =>
      resolveGlobeCdnUrl(base, globeVenueTypeCellsUrl(type)),
    venueH3CellUrl: (h3) => resolveGlobeCdnUrl(base, globeVenueH3CellUrl(h3)),
    venueGeopointsByTypeUrl: (type) =>
      resolveGlobeCdnUrl(base, globeVenueGeopointsByTypeUrl(type)),
    venueGeopointsBrandTypeUrl: (brand, type) =>
      resolveGlobeCdnUrl(base, globeVenueGeopointsBrandTypeUrl(brand, type)),
  };
}
