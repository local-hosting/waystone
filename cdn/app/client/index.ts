export type { ShapesCdnClient } from '../paths.js';
export { createShapesCdnClient } from '../paths.js';
export {
  loadShapesCrosswalkFromCdn,
  loadDmaRegionMapFromCdn,
  loadShapesCrosswalkStemFromCdn,
  type ShapesCdnClientLog,
  type LoadShapesCrosswalkFromCdnOptions,
} from '../core/shapes-crosswalk.js';
export {
  loadMarketDemographicsFromCdn,
  prefetchCdnDemographicsIndexes,
  type LoadMarketDemographicsFromCdnOptions,
} from '../core/demographics.js';

export { isGeoCdnConfigured, isShapesCdnConfigured, resolveGeoCdnBaseUrl, resolveShapesCdnBaseUrl } from '../core/config.js';
export {
  fetchShapesCdn,
  fetchShapesCdnJson,
  mergeShapesCdnInit,
  registerShapesCdnBytesObserver,
  resolveShapesCdnRequestUrl,
  type ShapesCdnBytesDetail,
  type ShapesCdnBytesObserver,
  type ShapesCdnFetchOptions,
} from '../core/fetch.js';
export {
  CANADA_PROVINCE_BY_PRUID,
  CANADA_PROVINCE_NAMES,
  provinceCodeFromName,
  provinceCodeFromPruid,
  provinceCodeFromShortCode,
  provinceNameFromCode,
} from '../layers/canada-provinces.js';

export { boundsFromFeature, boundsFromFeatures } from '../core/bounds.js';

export {
  fetchShapesCdnDmaColorCatalog,
  type DmaColorCatalogRequest,
} from '../layers/dma-color-catalog.js';
export { geoCdnStartupNote, resolveShapesCdnFetchOptions } from '../core/cdn-resolve.js';

export {
  clearCountyViewportCache,
  countyFeaturesToCollection,
  createCountyViewportLoader,
  mergeCountyFeaturesByFips,
  resolveStateCodesForViewportBounds,
  type CountyViewportLoaderOptions,
} from '../layers/county-viewport.js';
export {
  clearCellLayerCache,
  cellLayerResolutionForZoom,
  dmaCellLayerResolutionForZoom,
  DMA_CELL_LAYER_MAX_CELLS,
  createCellLayerLoader,
  pickLayersFromBundle,
  fetchCellLayerCatalog,
  probeCellLayerCatalog,
  clearCellLayerCatalogCache,
  registerCellLayerBundleRequestHook,
  CELL_LAYER_MAX_CELLS,
  type CellLayerLoaderOptions,
  type CellLayerBundleRequestDetail,
  type CellLayerBundleRequestHook,
  type CellLayerBundleV1,
  type CellLayerId,
} from '../layers/cell-layers.js';
export {
  clearCountyH3ClusterCache,
  countyH3ResolutionForZoom,
  COUNTY_H3_MIN_ZOOM,
  createCountyH3ClusterLoader,
  COUNTY_H3_MAX_CELLS,
  type CountyH3ClusterLoaderOptions,
} from '../layers/county-h3-clusters.js';
export {
  fetchCountyShapeFeature,
  fetchCountyShapesForFips,
  normalizeCountyFips,
  normalizeCountyName,
  resolveUsCountyShapeFeature,
} from '../layers/county.js';
export {
  fetchStateShapeFeature,
  normalizeStateCode,
  resolveUsStateShapeFeature,
  stateFeatureMatchesHint,
} from '../layers/state.js';
export {
  fetchStateCitiesGeoJson,
  fetchStatePlaceCatalog,
  fetchStatePlaceFeature,
  fetchStatePlaceFeatureFromUrl,
  fetchStatePlacesForViewport,
  findStatePlaceEntry,
  type StatePlaceCatalogEntry,
} from '../layers/place.js';
export {
  cdnPlaceDivisionCode,
  cdnPlaceDivisionKind,
  normalizeCdnPlaceProperties,
  withCanadaPlaceDivisionCode,
  withUsPlaceStateCode,
  type CdnPlaceDivisionKind,
  type CdnPlaceProperties,
} from '../layers/place-properties.js';
export {
  clearZipCatalogCache,
  fetchZipCatalog,
  fetchZipFeature,
  fetchZipFeatures,
  type ZipCatalogEntry,
} from '../layers/zip.js';
export {
  BOROUGH_COUNTY_ALIASES,
  resolvePlaceOrBoroughBounds,
  resolveShapeBounds,
  type GlobeShapeRef,
  type ResolveShapeBoundsOptions,
} from '../core/resolve-shape.js';
export {
  clearBoundaryOutlineCache,
  fetchCountiesBulkGeoJson,
  fetchStatesBulkGeoJson,
  prefetchBoundaryOutlines,
  prefetchCountyBoundaries,
  prefetchStateBoundaries,
} from '../core/bulk.js';
export {
  LEGACY_DMA_SLUG_ALIASES,
  canonicalDmaCdnSlug,
  canonicalDmaSlug,
  isLegacyDmaSlug,
  slugToDmaDisplayName,
  placesDataDemographicsSlugCandidates,
} from '../layers/dma-slug.js';
export {
  dmaSlugFromFeature,
  mergeDmaFeatureGeometries,
  upsertDmaFeatureBySlug,
} from '../layers/dma-feature-merge.js';
export {
  clearDmaMarketCatalogCache,
  fetchDmaMarketCatalog,
  formatDmaCatalogSuggestions,
  matchDmaSlugInCatalog,
  lookupDmaRegionForSlug,
  resolveDmaCatalogSlug,
  resolveDmaMarketFromCatalog,
  type DmaCatalogSlugMatch,
  type ResolvedDmaMarketCatalogEntry,
} from '../layers/dma-catalog.js';
export { dmaSlugFromQuery, fetchDmaMarketShapeFeature, resolveDmaShapeFromQuery } from '../layers/dma.js';
export {
  clearDmaRegionClusterCache,
  createDmaRegionClusterLoader,
  dmaCatalogEntriesFromRegionIndex,
  dmaFeaturesToCollection,
  dmaRegionBySlugFromRegionIndex,
  dmaSlugsFromRegionIndex,
  mergeDmaFeaturesBySlug,
  prefetchDmaRegionsForViewportBounds,
  resolveRegionIdsForSlugs,
  resolveRegionIdsForViewport,
  resolveRegionIdsForViewportBounds,
  type DmaRegionClusterLoader,
  type DmaRegionClusterLoaderOptions,
} from '../layers/dma-regions.js';
export {
  WAYSTONE_SHAPES_DEV_PROXY_PREFIX,
  rewriteShapesCdnUrlForDevProxy,
  type ShapesCdnDevProxyOptions,
} from '../core/dev-proxy.js';
export {
  shapesCdnOriginFromBaseUrl,
  injectShapesCdnPreconnect,
  shouldInjectCrossOriginPreconnect,
} from '../core/browser.js';
export { createShapesCdnOptions, type CreateShapesCdnOptionsInput } from '../core/options.js';
export {
  countiesBulkUrl,
  countyShapeUrl,
  globeCountiesBulkUrl,
  globeCountyShapeUrl,
  globeStateCitiesBulkUrl,
  globeStateCitiesCatalogUrl,
  globeStatesBulkUrl,
  globeCountryOutlineUrl,
  globeZipH3IndexUrl,
  globeShapesCrosswalkUrl,
  globeStateShapeUrl,
  globeDmaMarketShapePath,
  globeDmaMarketIndexPath,
  globeDmaMarketBundlePath,
  globeDmaRegionIndexPath,
  globeDmaRegionShardPath,
  dmaMarketShapeUrl,
  dmaMarketIndexUrl,
  dmaMarketBundleUrl,
  dmaRegionIndexUrl,
  dmaRegionShardUrl,
  resolveShapesCdnUrl,
  stateCitiesBulkUrl,
  stateCitiesCatalogUrl,
  globePlaceShapeUrl,
  placeShapeUrl,
  statesBulkUrl,
  stateShapeUrl,
  stateCountiesShardUrl,
  countyClusterIndexUrl,
  countyClusterShardUrl,
  globeCountyClusterIndexUrl,
  globeCountyClusterShardUrl,
  globeStateCountiesShardUrl,
} from '../paths.js';
export type {
  DmaCatalogEntry,
  DmaRegionBbox,
  DmaRegionClusterIndex,
  DmaRegionClusterIndexEntry,
  ViewportRegionResolveOptions,
} from '../types/dma.js';
