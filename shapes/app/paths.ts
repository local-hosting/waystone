/**
 * Globe CDN URL schema (./src/paths).
 */

import type { ShapesCdnCountry as GlobeCountry, ShapesCdnProvider as GlobeProvider } from './types/globe-cdn.js';
import { canadaDivisionKind } from './layers/canada-provinces.js';
import { compactH3CellId, expandH3CellId } from '@local-hosting/waystone/h3';
import { buildGlobeKvPath } from './edge/logical-routes.js';

export { canonicalVenueH3CellId } from './h3-cell-id.js';
export { compactH3CellId, expandH3CellId } from '@local-hosting/waystone/h3';

export const CDN_NAMESPACE = '/' as const;
export const GLOBE_DEFAULT_COUNTRY: GlobeCountry = 'us';

/** @deprecated Use CDN_NAMESPACE */
export const WAYSTONE_SHAPES_ROOT = CDN_NAMESPACE;

/** Scheme-aware US market browse root (`/country/us/market/dma`). */
export const GLOBE_US_MARKET_BROWSE_PATH = '/country/us/market';
export const GLOBE_US_MARKET_DMA_SCHEME = 'dma' as const;
export const GLOBE_US_MARKET_DMA_BASE_PATH = 'country/us/market/dma';

/** @legacy-compat flat DMA tree (`/country/us/dma`). */
export const GLOBE_US_DMA_BROWSE_PATH = '/country/us/dma';

/** Nielsen DMA polygons — `/country/us/market/dma/{slug}.json` on Globe CDN. */
export const NIELSEN_DMA_PROVIDER: GlobeProvider = {
  id: 'dma',
  kind: 'market',
  label: 'Market (DMA)',
  basePath: GLOBE_US_MARKET_DMA_BASE_PATH,
  indexUrl: `${GLOBE_US_MARKET_BROWSE_PATH}/${GLOBE_US_MARKET_DMA_SCHEME}`,
};

const GLOBE_COUNTRY_CODES = new Set<GlobeCountry>(['us', 'ca', 'gb', 'jp']);

/** CDN path under namespace root; US/CA data lives under `/country/{cc}/`. */
export function cdnUrl(...segments: string[]): string {
  const parts = segments.filter((segment) => segment.length > 0);
  if (parts.length > 0 && GLOBE_COUNTRY_CODES.has(parts[0] as GlobeCountry)) {
    parts.unshift('country');
  }
  return `/${parts.join('/')}`;
}

/** @deprecated Use cdnUrl */
export function globeUrl(...segments: string[]): string {
  return cdnUrl(...segments);
}


/** Finder-style country browse hub (`/country`). */
export function globeBrowseByCountryUrl(): string {
  return '/country';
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

/** @deprecated County migration heatmap — use platform migration-{region} lockers. */

/** Bulk state FeatureCollection — dissolved from counties at CDN export. */
/** Per-state place FeatureCollection bulk load for map layers. */
/** Per-state place boundaries (`/us/state/{st}/cities`). */
export function globeStateCitiesBulkUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  if (country === 'ca') return globeCanadaDivisionCitiesBulkUrl(state);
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
  if (country === 'ca') return globeCanadaDivisionCityCatalogUrl(state);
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

/** Dissolved national outline for country browse (`/country/{cc}/indexes/country.json`). */
export function globeCountryOutlineUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return cdnUrl(country, 'indexes', 'country.json');
}

/** Bulk ZIP↔H3 r5 index (`/us/indexes/zip-h3-index.json`). */
export function globeZipH3IndexUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return cdnUrl(country, 'indexes', 'zip-h3-index.json');
}

/** US geo index crosswalk stem (`/us/indexes/crosswalks/{stem}.json`). */
export function globeShapesCrosswalkUrl(
  stem: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const id = stem.trim().replace(/\.json$/i, '');
  return cdnUrl(country, 'indexes', 'crosswalks', `${id}.json`);
}

/** Per-state dissolved boundary (`/us/state/{code}.json`). */
export function globeStateShapeUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeAdmin1ShapeUrl(state, country);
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


/** Per-admin-1 dissolved boundary shard for any country. */
export function globeAdmin1ShapeUrl(
  admin1Code: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  if (country === 'ca') return globeCanadaDivisionShapeUrl(admin1Code);
  if (country === 'gb') return globeNationShapeUrl(admin1Code, country);
  if (country === 'jp') return globeJapanPrefectureShapeUrl(admin1Code, country);
  return globeCountryUrl(country, 'state', `${admin1Code.toLowerCase()}.json`);
}

export function globeNationLayerIndexUrl(country: GlobeCountry = 'gb'): string {
  return globeCountryUrl(country, 'layer', 'nation');
}

export function globeNationShapeUrl(
  nationCode: string,
  country: GlobeCountry = 'gb'
): string {
  return globeCountryUrl(country, 'nation', `${nationCode.toLowerCase()}.json`);
}

export function globeNationIndexUrl(country: GlobeCountry = 'gb'): string {
  return globeCountryUrl(country, 'layer', 'nation');
}

export function globeCanadaProvinceIndexUrl(): string {
  return globeCountryUrl('ca', 'layer', 'province');
}

export function globeCanadaTerritoryIndexUrl(): string {
  return globeCountryUrl('ca', 'layer', 'territory');
}

export function globeJapanPrefectureLayerIndexUrl(country: GlobeCountry = 'jp'): string {
  return globeCountryUrl(country, 'layer', 'prefecture');
}

export function globeJapanPrefectureShapeUrl(
  prefectureCode: string,
  country: GlobeCountry = 'jp'
): string {
  return globeCountryUrl(country, 'prefecture', `${prefectureCode.trim()}.json`);
}

export function globeJapanPrefectureIndexUrl(
  prefectureCode: string,
  country: GlobeCountry = 'jp'
): string {
  return globeCountryUrl(country, 'prefecture', prefectureCode.trim());
}

/** Canada province or territory browse page (`/ca/province/{code}` or `/ca/territory/{code}`). */
export function globeCanadaDivisionIndexUrl(code: string): string {
  const kind = canadaDivisionKind(code);
  return globeCountryUrl('ca', kind, code.toLowerCase());
}

/** Canada dissolved boundary shard (`/ca/province/{code}.json` or `/ca/territory/{code}.json`). */
export function globeCanadaDivisionShapeUrl(code: string): string {
  const kind = canadaDivisionKind(code);
  return globeCountryUrl('ca', kind, `${code.toLowerCase()}.json`);
}

/** Canada subdivision browse page under one province or territory. */
export function globeCanadaDivisionCityBrowseUrl(code: string): string {
  const kind = canadaDivisionKind(code);
  return globeCountryUrl('ca', kind, code.toLowerCase(), 'city');
}

/** Canada subdivision catalog JSON for one province or territory. */
export function globeCanadaDivisionCityCatalogUrl(code: string): string {
  const kind = canadaDivisionKind(code);
  return cdnUrl('ca', kind, code.toLowerCase(), 'city', 'index.json');
}

/** Bulk subdivision FeatureCollection for one province or territory. */
export function globeCanadaDivisionCitiesBulkUrl(code: string): string {
  const kind = canadaDivisionKind(code);
  return cdnUrl('ca', kind, code.toLowerCase(), 'cities');
}

export function globeStateLayerIndexUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'layer', 'state');
}

export function globeStateDivisionIndexUrl(
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  if (country === 'ca') return globeCanadaDivisionIndexUrl(state);
  if (country === 'gb') return globeCountryUrl(country, 'nation', state.toLowerCase());
  if (country === 'jp') return globeJapanPrefectureIndexUrl(state, country);
  return globeCountryUrl(country, 'state', state.toLowerCase());
}

export function globeZipLayerIndexUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'layer', 'zip');
}

export function globeCityLayerIndexUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'layer', 'city');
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
    const kind = canadaDivisionKind(code);
    return globeCountryUrl(country, kind, code, 'city', slug);
  }
  return globeCountryUrl(country, 'state', code, 'city', slug);
}

/** On-disk city shard (`/country/{cc}/state|province/{code}/city/{slug}`). */
export function globePlaceStorageUrl(
  state: string,
  placeSlug: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globePlaceShapeUrl(state, placeSlug, country);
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
export function globeMarketSchemesIndexUrl(
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'market');
}

export function globeMarketSchemeIndexUrl(
  scheme: string = GLOBE_US_MARKET_DMA_SCHEME,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'market', scheme);
}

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

/** Single DMA boundary (`/country/us/market/dma/{slug}.json`). Extensionless path is for Globe browser UI. */
export function globeDmaMarketShapeUrl(
  slug: string,
  _country?: GlobeCountry
): string {
  return `${globeMarketUrl(NIELSEN_DMA_PROVIDER, slug.trim().toLowerCase())}.json`;
}

/** H3 r2 DMA cluster catalog under US market DMA. @deprecated Use regions. */
export function globeDmaR2IndexUrl(_country?: GlobeCountry): string {
  return cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'r2', 'index.json');
}

/** DMA polygons for one H3 r2 cell under US market DMA. @deprecated Use regions. */
export function globeDmaR2ClusterUrl(
  cellId: string,
  _country?: GlobeCountry
): string {
  const id = compactH3CellId(cellId);
  return cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'r2', `${id}.json`);
}

/** GEOREF_US_REGIONS DMA catalog (`/country/us/market/dma/regions/index.json`). */
export function globeDmaRegionIndexUrl(_country?: GlobeCountry): string {
  return cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'regions', 'index.json');
}

/** DMA polygons for one macro-region (`/country/us/market/dma/regions/{regionId}.json`). */
export function globeDmaRegionShardUrl(
  regionId: string,
  _country?: GlobeCountry
): string {
  const id = regionId.trim().toLowerCase();
  return cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'regions', `${id}.json`);
}


/** Platform H3 cell crosswalk catalog (`/h3/index.json`). */
export function globeH3IndexUrl(
  _country?: GlobeCountry
): string {
  return cdnUrl('h3');
}

/** @deprecated Use globeH3IndexUrl */
export function globeH3CatalogUrl(...args: Parameters<typeof globeH3IndexUrl>): string {
  return globeH3IndexUrl(...args);
}

/** Canonical crosswalk shard URL (`/h3/r{N}/{cellId}`). */
export function globeH3ShardUrl(resolution: number, cellId: string): string {
  const id = cellId.trim().toLowerCase();
  return cdnUrl('h3', `r${resolution}`, id);
}

/** Unified H3 cell bundle — county, dma, … (`/h3/{cellId}.json`). */
export function globeH3BundleUrl(cellId: string): string {
  const id = cellId.trim().toLowerCase();
  return cdnUrl('h3', `${id}.json`);
}

/** Catalog for viewport cell layer bundles (`/h3/layers/index.json`). */
export function globeH3LayerCatalogUrl(): string {
  return cdnUrl('h3', 'layers', 'index.json');
}


/** Platform geohash crosswalk catalog (`/gh/index.json`). */
export function globeGeohashIndexUrl(
  _country?: GlobeCountry
): string {
  return cdnUrl('gh');
}

/** Canonical crosswalk shard URL (`/gh/p{N}/{geohash}`). */
export function globeGeohashShardUrl(precision: number, geohash: string): string {
  const id = geohash.trim().toLowerCase();
  return cdnUrl('gh', `p${precision}`, id);
}

/** Browse catalog for anonymous venue H3 cells by POI type. */

/** @deprecated Use globeH3IndexUrl */
export function globeCellIndexUrl(...args: Parameters<typeof globeH3IndexUrl>): string {
  return globeH3IndexUrl(...args);
}
/** @deprecated Use globeH3ShardUrl */
export function globeCellShardUrl(resolution: number, cellId: string): string {
  return globeH3ShardUrl(resolution, cellId);
}
/** @deprecated Use globeH3BundleUrl */
export function globeCellBundleUrl(cellId: string): string {
  return globeH3BundleUrl(cellId);
}
/** @deprecated Use globeH3LayerCatalogUrl */
export function globeCellLayerCatalogUrl(): string {
  return globeH3LayerCatalogUrl();
}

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

/** Join CDN origin (no trailing slash) with a globe path from cdnUrl helpers. */
export function resolveShapesCdnUrl(baseUrl: string, path: string): string {
  const base = baseUrl.trim().replace(/\/$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}`;
}

export type ShapesCdnClient = {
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
};



/** Join a deployment origin with relative globe path helpers. */
export function countiesBulkUrl(baseUrl: string): string {
  return resolveShapesCdnUrl(baseUrl, globeCountiesBulkUrl());
}

export function statesBulkUrl(baseUrl: string): string {
  return resolveShapesCdnUrl(baseUrl, globeStatesBulkUrl());
}

export function countyShapeUrl(baseUrl: string, fips: string): string {
  return resolveShapesCdnUrl(baseUrl, globeCountyShapeUrl(fips));
}

export function stateShapeUrl(baseUrl: string, state: string): string {
  return resolveShapesCdnUrl(baseUrl, globeStateShapeUrl(state));
}

export function zipShapeUrl(baseUrl: string, zip: string): string {
  return resolveShapesCdnUrl(baseUrl, globeZipShapeUrl(zip));
}

export function zipIndexUrl(baseUrl: string): string {
  return resolveShapesCdnUrl(baseUrl, cdnUrl('us', 'zip', 'index.json'));
}

export function stateCitiesBulkUrl(
  baseUrl: string,
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return resolveShapesCdnUrl(baseUrl, globeStateCitiesBulkUrl(state, country));
}

export function stateCitiesCatalogUrl(
  baseUrl: string,
  state: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return resolveShapesCdnUrl(baseUrl, globeStateCitiesCatalogUrl(state, country));
}

export function placeShapeUrl(
  baseUrl: string,
  state: string,
  placeSlug: string,
  country: GlobeCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return resolveShapesCdnUrl(baseUrl, globePlaceShapeUrl(state, placeSlug, country));
}

export function dmaMarketShapeUrl(baseUrl: string, slug: string): string {
  return resolveShapesCdnUrl(baseUrl, globeDmaMarketShapeUrl(slug));
}

export function dmaMarketIndexUrl(baseUrl: string): string {
  return resolveShapesCdnUrl(baseUrl, cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'index.json'));
}

export function dmaMarketBundleUrl(baseUrl: string): string {
  return resolveShapesCdnUrl(baseUrl, cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'all.json'));
}

export function dmaRegionIndexUrl(baseUrl: string): string {
  return resolveShapesCdnUrl(baseUrl, globeDmaRegionIndexUrl());
}

export function dmaRegionShardUrl(baseUrl: string, regionId: string): string {
  return resolveShapesCdnUrl(baseUrl, globeDmaRegionShardUrl(regionId));
}

export function stateCountiesShardUrl(baseUrl: string, state: string): string {
  return resolveShapesCdnUrl(baseUrl, globeStateCountiesShardUrl(state));
}

export function countyClusterIndexUrl(baseUrl: string, resolution = 2): string {
  return resolveShapesCdnUrl(baseUrl, globeCountyClusterIndexUrl(resolution));
}

export function countyClusterShardUrl(baseUrl: string, cellId: string, resolution = 2): string {
  return resolveShapesCdnUrl(baseUrl, globeCountyClusterShardUrl(cellId, resolution));
}

export const globeDmaMarketShapePath = globeDmaMarketShapeUrl;
export const globeDmaMarketIndexPath = () => cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'index.json');
export const globeDmaMarketBundlePath = () => cdnUrl(NIELSEN_DMA_PROVIDER.basePath, 'all.json');
export { globeDmaRegionIndexUrl as globeDmaRegionIndexPath, globeDmaRegionShardUrl as globeDmaRegionShardPath };


/** Resolve full CDN URLs from a deployment origin (e.g. https://shapes.example). */
export function createShapesCdnClient(baseUrl: string): ShapesCdnClient {
  const base = baseUrl.trim().replace(/\/$/, '');
  return {
    baseUrl: base,
    countiesMigrationUrl: () =>
      resolveShapesCdnUrl(base, globeCountiesMigrationUrl()),
    countyShapeUrl: (fips) =>
      resolveShapesCdnUrl(base, globeCountyShapeUrl(fips)),
    statesBulkUrl: () =>
      resolveShapesCdnUrl(base, globeStatesBulkUrl()),
    zipShapeUrl: (zip) => resolveShapesCdnUrl(base, globeZipShapeUrl(zip)),
    zipDemographicsUrl: (zip) => resolveShapesCdnUrl(base, globeZipShapeUrl(zip)),
    cellCrosswalkCatalogUrl: () => resolveShapesCdnUrl(base, globeH3IndexUrl()),
    cellShardUrl: (resolution, cellId) =>
      resolveShapesCdnUrl(base, globeH3ShardUrl(resolution, cellId)),
    cellBundleUrl: (cellId) => resolveShapesCdnUrl(base, globeH3BundleUrl(cellId)),
    cellLayerCatalogUrl: () => resolveShapesCdnUrl(base, globeH3LayerCatalogUrl()),
    dmaMarketShapeUrl: (slug) =>
      resolveShapesCdnUrl(base, globeDmaMarketShapeUrl(slug)),
  };
}
