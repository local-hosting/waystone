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
  globeStateCitiesCatalogUrl,
  globePlaceShapeUrl,
  globeStatesBulkUrl,
  globeStateShapeUrl,
  globeStateCountiesShardUrl,
  globeCountyClusterIndexUrl,
  globeCountyClusterShardUrl,
  globeCountiesMigrationUrl,
  globeCountyShapeUrl,
  globeZipShapeUrl,
  globeAdminStatesIndexUrl,
  globeAdminStateIndexUrl,
  globeAdminZipIndexUrl,
  globeMarketsIndexUrl,
  globeMarketUrl,
  globeMarketIndexUrl,
  globeCellIndexUrl,
  globeCellShardUrl,
  globeCellBundleUrl,
  globeCellLayerCatalogUrl,
  globeDmaMarketShapeUrl,
  globeDmaR2ClusterUrl,
  globeDmaR2IndexUrl,
  globeDmaRegionIndexUrl,
  globeDmaRegionShardUrl,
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

export function globeMarketsRelPath(...segments: string[]): string {
  return path.join('markets', ...segments.filter(Boolean));
}

export function globeMarketRelPath(
  provider: GlobeCdnProvider,
  slug: string,
  _country?: GlobeCdnCountry
): string {
  return globeProviderRelPath(provider, slug);
}

export function globeProviderRelPath(
  provider: GlobeCdnProvider,
  ...segments: string[]
): string {
  return path.join(...provider.basePath.split('/'), ...segments.filter(Boolean));
}

