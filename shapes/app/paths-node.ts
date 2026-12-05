/**
 * Globe CDN URL and disk path builders (no `/globe` prefix).
 * URL helpers are re-exported from globe-urls.ts (browser-safe).
 */

import * as path from 'path';
import type { ShapesCdnCountry as GlobeCountry, ShapesCdnProvider as GlobeProvider } from './types/globe-cdn.js';

export {
  CDN_NAMESPACE,
  WAYSTONE_SHAPES_ROOT,
  GLOBE_DEFAULT_COUNTRY,
  NIELSEN_DMA_PROVIDER,
  cdnUrl,
  globeUrl,
  globeCountryUrl,
  globeCountiesBulkUrl,
  globeStateCitiesBulkUrl,
  globeStateCityBrowseUrl,
  globeStateCityCatalogUrl,
  globeStateCountyBrowseUrl,
  globeStateCountyCatalogUrl,
  globeStateZipBrowseUrl,
  globeStateZipCatalogUrl,
  globeStateCitiesCatalogUrl,
  globePlaceShapeUrl,
  globeStatesBulkUrl,
  globeCountryOutlineUrl,
  globeStateShapeUrl,
  globeAdmin1ShapeUrl,
  globeNationShapeUrl,
  globeNationLayerIndexUrl,
  globeNationIndexUrl,
  globeStateCountiesShardUrl,
  globeCountyClusterIndexUrl,
  globeCountyClusterShardUrl,
  globeCountiesMigrationUrl,
  globeCountyShapeUrl,
  globeZipShapeUrl,
  globeCanadaDivisionCityBrowseUrl,
  globeCanadaDivisionCityCatalogUrl,
  globeCanadaDivisionCitiesBulkUrl,
  globeCanadaDivisionIndexUrl,
  globeCanadaDivisionShapeUrl,
  globeCanadaProvinceIndexUrl,
  globeCanadaTerritoryIndexUrl,
  globeJapanPrefectureLayerIndexUrl,
  globeJapanPrefectureShapeUrl,
  globeJapanPrefectureIndexUrl,
  globeStateLayerIndexUrl,
  globeStateDivisionIndexUrl,
  globeZipLayerIndexUrl,
  globeZipH3IndexUrl,
  globeShapesCrosswalkUrl,
  globeMarketsIndexUrl,
  globeMarketSchemesIndexUrl,
  globeMarketSchemeIndexUrl,
  globeVenuesIndexUrl,
  globeMarketUrl,
  globeMarketIndexUrl,
  globeH3IndexUrl,
  globeH3ShardUrl,
  globeH3BundleUrl,
  globeH3CatalogUrl,
  globeGeohashIndexUrl,
  globeGeohashShardUrl,
  globeDmaMarketShapeUrl,
  globeDmaR2ClusterUrl,
  globeDmaR2IndexUrl,
  globeDmaRegionIndexUrl,
  globeDmaRegionShardUrl,
  globeCityLayerIndexUrl,
  globeCityUrl,
  resolveShapesCdnUrl,
  canonicalVenueH3CellId,
  compactH3CellId,
  expandH3CellId,
} from './paths.js';

export function globeCountryRelPath(
  country: GlobeCountry = 'us',
  ...segments: string[]
): string {
  return path.join('country', country, ...segments.filter(Boolean));
}

export function globeMarketsRelPath(...segments: string[]): string {
  return path.join('markets', ...segments.filter(Boolean));
}

export function globeMarketRelPath(
  provider: GlobeProvider,
  slug: string,
  _country?: GlobeCountry
): string {
  return globeProviderRelPath(provider, slug);
}

export function globeProviderRelPath(
  provider: GlobeProvider,
  ...segments: string[]
): string {
  return path.join(...provider.basePath.split('/'), ...segments.filter(Boolean));
}

