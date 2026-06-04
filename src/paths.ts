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
  zipDemographicsUrl(zip: string): string;
  zipH3IndexUrl(): string;
  marketCellsIndexUrl(): string;
};

/** Resolve full CDN URLs from a deployment origin (e.g. https://cdn-corio.vercel.app). */
export function createGlobeCdnClient(baseUrl: string): GlobeCdnClient {
  const base = baseUrl.trim().replace(/\/$/, '');
  return {
    baseUrl: base,
    zipDemographicsUrl: (zip) => resolveGlobeCdnUrl(base, globeZipShapeUrl(zip)),
    zipH3IndexUrl: () => resolveGlobeCdnUrl(base, globeZipH3IndexUrl()),
    marketCellsIndexUrl: () => resolveGlobeCdnUrl(base, globeMarketCellsIndexUrl()),
  };
}
