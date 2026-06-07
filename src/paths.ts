/**
 * Globe CDN URL schema (@corio-platforms/cdn/paths).
 */

import type { GlobeCdnCountry, GlobeCdnProvider } from './types/globe-cdn.js';
import { expandH3CellId } from './h3-cell-id.js';

export {
  canonicalVenueH3CellId,
  compactH3CellId,
  expandH3CellId,
} from './h3-cell-id.js';

export const CDN_NAMESPACE = '/' as const;
export const GLOBE_DEFAULT_COUNTRY: GlobeCdnCountry = 'us';

/** @deprecated Use CDN_NAMESPACE */
export const GLOBE_CDN_ROOT = CDN_NAMESPACE;

/** @deprecated DMA boundary geo is on geo-catalog / geo-region lockers — not Globe CDN. */
export const NIELSEN_DMA_PROVIDER: GlobeCdnProvider = {
  id: 'dma',
  kind: 'market',
  label: 'DMA',
  basePath: 'markets/dma',
  indexUrl: '/us/markets/dma',
};

export function cdnUrl(...segments: string[]): string {
  return `/${segments.filter(Boolean).join('/')}`;
}

/** @deprecated Use cdnUrl */
export function globeUrl(...segments: string[]): string {
  return cdnUrl(...segments);
}

export function globeCountryUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY,
  ...segments: string[]
): string {
  return cdnUrl(country, ...segments);
}

/** Bulk county FeatureCollection — indexes layer, not a county shape shard. */
export function globeCountiesBulkUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'indexes', 'counties.json');
}

/** @deprecated Use globeCountiesBulkUrl */
export function globeAdminCountiesAllUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountiesBulkUrl(country);
}

/** @deprecated County migration heatmap — use platform migration-{region} lockers. */

/** Bulk state FeatureCollection — dissolved from counties at CDN export. */
/** Per-state place FeatureCollection bulk load for map layers. */
export function globeStateCitiesBulkUrl(
  state: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'indexes', `cities-${state.toLowerCase()}.json`);
}

export function globeStatesBulkUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'indexes', 'states.json');
}
export function globeCountiesMigrationUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'county', 'migration.json');
}

export function globeCountyShapeUrl(
  fips: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'county', fips);
}

export function globeZipShapeUrl(
  zip: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'zip', zip);
}

export function globeAdminStatesIndexUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'state');
}

export function globeAdminStateIndexUrl(
  state: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'state', state.toLowerCase());
}

export function globeAdminZipIndexUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'zip');
}

export function globeAdminCitiesIndexUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'city', 'index');
}

export function globeAdminStateCitiesIndexUrl(
  state: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'city', state.toLowerCase(), 'index');
}

export function globeCityUrl(
  state: string,
  citySlug: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'city', state.toLowerCase(), citySlug);
}

export function globeMarketsIndexUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'markets');
}

export function globeMarketUrl(
  provider: GlobeCdnProvider,
  slug: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, provider.basePath, slug);
}

export function globeMarketIndexUrl(
  provider: GlobeCdnProvider,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, provider.basePath);
}

/** Macro-region DMA boundary bundle (`/us/markets/dma/regions/{region}`). */
export function globeDmaRegionShapeUrl(
  region: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const slug = region.trim().toLowerCase();
  return globeCountryUrl(country, NIELSEN_DMA_PROVIDER.basePath, 'regions', slug);
}

/** Single DMA boundary (`/us/markets/dma/{slug}`). */
export function globeDmaMarketShapeUrl(
  slug: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeMarketUrl(NIELSEN_DMA_PROVIDER, slug.trim().toLowerCase(), country);
}

/** H3 r5 crosswalk catalog (regional shard menu). */
export function globeH3IndexUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'h3');
}

export function globeH3RegionShardUrl(
  region: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const slug = region.trim().toLowerCase();
  return globeCountryUrl(country, 'h3', `${slug}.json`);
}

/** @deprecated Legacy monolith path — use globeH3IndexUrl + regional shards. */
export function globeZipH3IndexUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'indexes', 'zip-h3-index.json');
}

export function globeMarketCellsIndexUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'indexes', 'market-cells.json');
}

/** Browse catalog for anonymous venue H3 cells by POI type. */
export function globeVenuesIndexUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'venues');
}

export function globeVenueGeopointsUrl(
  brand: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const slug = brand.trim().toLowerCase();
  return globeCountryUrl(country, 'venues', slug, 'index.json');
}

export function globeVenueTypesCatalogUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'venues', 'types', 'index.json');
}

/** Browse catalog for one POI type (H3 cell list). */
export function globeVenueTypeBrowseUrl(
  type: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const slug = type.trim().toLowerCase().replace(/\s+/g, '_');
  return globeCountryUrl(country, 'venues', 'types', slug);
}

/** Bulk H3 cell set for one POI type (map boot). */
export function globeVenueTypeCellsUrl(
  type: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const slug = type.trim().toLowerCase().replace(/\s+/g, '_');
  return globeCountryUrl(country, 'venues', 'types', slug, 'cells.json');
}

/** @deprecated Use globeVenueTypeCellsUrl */
export function globeVenueGeopointsByTypeUrl(
  type: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeVenueTypeCellsUrl(type, country);
}

/** Anonymous venue occupancy at one H3 cell (GeoJSON FC; expanded 15-char id in URL). */
export function globeVenueH3CellUrl(
  h3: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const cell = expandH3CellId(h3);
  return globeCountryUrl(country, 'venues', 'h3', `${cell}.json`);
}

/** Brand slice filtered to one type. */
export function globeVenueGeopointsBrandTypeUrl(
  brand: string,
  type: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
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
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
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
  h3CrosswalkCatalogUrl(): string;
  h3RegionShardUrl(region: string): string;
  dmaRegionShapeUrl(region: string): string;
  dmaMarketShapeUrl(slug: string): string;
  /** @deprecated Use h3CrosswalkCatalogUrl + h3RegionShardUrl. */
  zipH3IndexUrl(): string;
  /** @deprecated Market cell catalog lives on census-catalog locker; not on CDN. */
  marketCellsIndexUrl(): string;
  venuesIndexUrl(): string;
  venueGeopointsUrl(brand: string): string;
  venueTypesCatalogUrl(): string;
  venueTypeCellsUrl(type: string): string;
  venueH3CellUrl(h3: string): string;
  /** @deprecated */ venueGeopointsByTypeUrl(type: string): string;
  venueGeopointsBrandTypeUrl(brand: string, type: string): string;
};

/** Resolve full CDN URLs from a deployment origin (e.g. https://cdn-corio.vercel.app). */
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
    h3CrosswalkCatalogUrl: () => resolveGlobeCdnUrl(base, globeH3IndexUrl()),
    h3RegionShardUrl: (region) =>
      resolveGlobeCdnUrl(base, globeH3RegionShardUrl(region)),
    dmaRegionShapeUrl: (region) =>
      resolveGlobeCdnUrl(base, globeDmaRegionShapeUrl(region)),
    dmaMarketShapeUrl: (slug) =>
      resolveGlobeCdnUrl(base, globeDmaMarketShapeUrl(slug)),
    zipH3IndexUrl: () => resolveGlobeCdnUrl(base, globeZipH3IndexUrl()),
    marketCellsIndexUrl: () => resolveGlobeCdnUrl(base, globeMarketCellsIndexUrl()),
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
