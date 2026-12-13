export type {
  GeoJsonLoadRequest,
  GeoJsonLoader,
  GeoJsonLoaderContext,
  GeoJsonLoaderResult,
  ViewportContext,
} from '@local-hosting/waystone/core/types/geojson-loader';
export { bindDebouncedMapMoveend, bindIncrementalViewportSync } from './viewport-sync';
export { featuresMapToCollection, mergeFeaturesById } from './merge';
export {
  clearLayerDatasetMounts,
  registerLayerDatasetMount,
  resolveLayerDatasetMount,
  unregisterLayerDatasetMount,
  type LayerDatasetMountFn,
} from './registry';
export {
  OVERTURE_THEME_LAYERS,
  OVERTURE_TILES_BASE_URL,
  buildOvertureArchiveUrl,
  buildOvertureLayer,
  overtureDatasetId,
  registerOvertureLayerDatasets,
  unregisterOvertureLayerDatasets,
  type OvertureLayerDatasetsOptions,
  type OvertureTileTheme,
} from './overture-tiles';
export {
  h3CellIdsForViewportLoad,
  loadFeatureCollectionShardsForH3Cells,
  normalizeLoadedCellId,
  type ViewportH3LoadOptions,
} from './shard-loader';
