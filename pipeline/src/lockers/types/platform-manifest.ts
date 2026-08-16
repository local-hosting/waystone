/** Unified platform manifest — layer menu + region index for Fieldwise resolution. */

export type PlatformRegionKind =
  | 'dma'
  | 'cma'
  | 'metro'
  | 'hub_zone'
  | 'admin1'
  | 'h3'
  | 'brand';

export type PlatformLayerManifestEntry = {
  layerId: string;
  version?: number;
  vintage?: string;
  regionKind: PlatformRegionKind;
  lockerNamePattern: string;
  payloadKey?: string;
  payloadFormat?: 'json' | 'protobuf';
  payloadCompression?: 'none' | 'gzip';
  schemaVersion?: number;
};

export type PlatformRegionIndexEntry = {
  country: string;
  regionKind: PlatformRegionKind;
  regionId: string;
  marketSlug?: string;
  layerIds: string[];
};

export type PlatformH3RegionRef = {
  country: string;
  regionId: string;
  regionKind: PlatformRegionKind;
};

export type PlatformManifestV1 = {
  packageId: string;
  version: number;
  layers: PlatformLayerManifestEntry[];
  regions: PlatformRegionIndexEntry[];
  /** H3 r5 compact cell → DMA slug for attribute layers (census, coverage). */
  h3ToDma?: Record<string, string>;
  h3ToRegion?: Record<string, PlatformH3RegionRef>;
};
