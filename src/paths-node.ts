/**
 * Globe CDN URL and disk path builders (no `/globe` prefix).
 * URL helpers are re-exported from globe-urls.ts (browser-safe).
 */

import * as path from 'path';
import type { GlobeCdnCountry, GlobeCdnProvider } from './types/globe-cdn.js';

export {
  CDN_NAMESPACE,
  GLOBE_CDN_ROOT,
  GLOBE_DEFAULT_COUNTRY,
  NIELSEN_DMA_PROVIDER,
  cdnUrl,
  globeUrl,
  globeCountryUrl,
  globeAdminCountiesAllUrl,
  globeCountiesBulkUrl,
  globeStateCitiesBulkUrl,
  globeStatesBulkUrl,
  globeCountiesMigrationUrl,
  globeCountyShapeUrl,
  globeZipShapeUrl,
  globeAdminStatesIndexUrl,
  globeAdminStateIndexUrl,
  globeAdminZipIndexUrl,
  globeMarketsIndexUrl,
  globeMarketUrl,
  globeMarketIndexUrl,
  globeDmaRegionShapeUrl,
  globeDmaMarketShapeUrl,
  globeH3IndexUrl,
  globeH3RegionShardUrl,
  globeZipH3IndexUrl,
  globeMarketCellsIndexUrl,
  globeVenuesIndexUrl,
  globeVenueGeopointsUrl,
  globeVenueGeopointsBrandTypeUrl,
  globeVenueGeopointsByTypeUrl,
  globeVenueTypeBrowseUrl,
  globeVenueTypeCellsUrl,
  globeVenueH3CellUrl,
  globeVenueTypesCatalogUrl,
  globeAdminCitiesIndexUrl,
  globeAdminStateCitiesIndexUrl,
  globeCityUrl,
  globeAdminStateCityUrl,
  resolveGlobeCdnUrl,
  canonicalVenueH3CellId,
  compactH3CellId,
  expandH3CellId,
} from './paths.js';

export function globeCountryRelPath(
  country: GlobeCdnCountry = 'us',
  ...segments: string[]
): string {
  return path.join(country, ...segments.filter(Boolean));
}

export function globeMarketRelPath(
  provider: GlobeCdnProvider,
  slug: string,
  country: GlobeCdnCountry = 'us'
): string {
  return globeProviderRelPath(provider, country, slug);
}

export function globeProviderRelPath(
  provider: GlobeCdnProvider,
  country: GlobeCdnCountry = 'us',
  ...segments: string[]
): string {
  return path.join(country, ...provider.basePath.split('/'), ...segments.filter(Boolean));
}

