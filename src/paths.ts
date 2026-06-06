/**
 * Globe CDN URL schema (@corio-platforms/cdn/paths).
 */

import type { GlobeCdnCountry, GlobeCdnProvider } from './types/globe-cdn.js';
export { compactH3CellId, expandH3CellId } from './h3-cell-id.js';

export const CDN_NAMESPACE = '/' as const;
export const GLOBE_DEFAULT_COUNTRY: GlobeCdnCountry = 'us';

/** @deprecated Use CDN_NAMESPACE */
export const GLOBE_CDN_ROOT = CDN_NAMESPACE;

export const NIELSEN_DMA_PROVIDER: GlobeCdnProvider = {
  id: 'dma',
  kind: 'market',
  label: 'DMA',
  basePath: 'markets/dma',
  indexUrl: '/us/markets/dma/index',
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

export function globeAdminCountiesAllUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'counties', 'all');
}

/** County migration heatmap GeoJSON (lazy-loaded map layer + Ask grounding). */
export function globeCountiesMigrationUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'counties', 'migration.json');
}

export function globeCountyShapeUrl(
  fips: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'counties', fips);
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
  return globeCountryUrl(country, 'states', 'index');
}

export function globeAdminStateIndexUrl(
  state: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'states', state.toLowerCase(), 'index');
}

export function globeAdminZipIndexUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'zip', 'index');
}

export function globeMarketsIndexUrl(
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  return globeCountryUrl(country, 'markets', 'index');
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
  return globeCountryUrl(country, provider.basePath, 'index');
}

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
  return globeCountryUrl(country, 'venues', 'index');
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
  return globeCountryUrl(country, 'venues', 'types', slug, 'index');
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

/** Anonymous venue occupancy at one H3 cell (JSON API; on-disk atom is extensionless). */
export function globeVenueH3CellUrl(
  h3: string,
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): string {
  const cell = h3.trim().toLowerCase();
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
  return globeCountryUrl(country, 'states', state.toLowerCase(), 'cities', citySlug);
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
  zipDemographicsUrl(zip: string): string;
  zipH3IndexUrl(): string;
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
    zipDemographicsUrl: (zip) => resolveGlobeCdnUrl(base, globeZipShapeUrl(zip)),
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
