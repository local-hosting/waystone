import type { FeatureCollection } from 'geojson';

/** Layer keys accepted by client `?layers=` and bundle `layers` object. */
export type CellLayerId = 'county' | 'dma';

export type CellLayerBundleV1 = {
  version: 1;
  cellId: string;
  resolution: number;
  layers: Partial<Record<CellLayerId, FeatureCollection>>;
};

export type CellLayerCatalogV1 = {
  version: 1;
  /** Static bundle path — resolution is encoded in `{cellId}`. */
  urlPattern: '/h3/r{resolution}/{cellId}.json';
  /** Client-side layer filter (no edge rewrite required). */
  queryLayers: readonly CellLayerId[];
  layerKeys: readonly CellLayerId[];
  resolutions: readonly number[];
  countyMinZoom: number;
  count: number;
  /** Sparse index — only these cell ids have bundles on CDN. */
  cellIds: readonly string[];
};
