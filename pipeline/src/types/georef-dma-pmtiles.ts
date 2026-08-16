/** DMA boundary PMTiles — catalog manifest + shard locker parts. */

export const GEOREF_DMA_PMTILES_LAYER = 'dma' as const;
export const GEOREF_DMA_PMTILES_PART_LAYER_PATH = 'dma/pmtiles/part/{n}' as const;

/** Manifest on geo-catalog — references shard locker (C), no inline bytes. */
export type GeorefDmaPmtilesManifest = {
  format: 'pmtiles';
  sourceLayer: typeof GEOREF_DMA_PMTILES_LAYER;
  minzoom: number;
  maxzoom: number;
  bytes: number;
  featureCount: number;
  encoding: 'locker-shard';
  lockerName: string;
  partCount: number;
  partLayerPath: typeof GEOREF_DMA_PMTILES_PART_LAYER_PATH;
  lockerDid?: string;
  gatewayUrl?: string;
};

/** Part item on geo-region-{id} locker (`georef.shape.dma.pmtiles.part.{n}`). */
export type GeorefDmaPmtilesPart = {
  encoding: 'base64';
  index: number;
  data: string;
};

/** @deprecated Pre-shard inline payloads. */
export type GeorefDmaPmtilesLegacyPayload = {
  format: 'pmtiles';
  sourceLayer: typeof GEOREF_DMA_PMTILES_LAYER;
  minzoom: number;
  maxzoom: number;
  bytes: number;
  featureCount: number;
  encoding: 'base64' | 'base64-chunked';
  data?: string;
  chunkCount?: number;
};

export type GeorefDmaPmtilesBuilt = {
  manifest: GeorefDmaPmtilesManifest;
  parts: GeorefDmaPmtilesPart[];
};
