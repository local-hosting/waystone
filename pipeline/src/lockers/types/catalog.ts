/** Catalog JSON under `build/` before Trustbase publish. */

export type GeorefCatalogMeta = {
  h3R5Resolution: number;
  h3R4Resolution: number;
  h3R5CellCount: number;
  h3R4CellCount: number;
  zipCount: number;
  zipH3Index: string;
};

/** @deprecated v1 advertised locker shape keys — shapes are on Globe CDN now. */
export interface GeorefCatalogV1 {
  packageId: 'georef-conus';
  version: 1;
  description: string;
  geokit: string;
  lockerKeys: {
    catalog: string;
    crosswalks: string;
    shapes: string;
  };
  crosswalks: string[];
  shapes: string[];
  syncShard: { resolution: number; cells: number };
  meta: GeorefCatalogMeta;
}

/** Current georef catalog — crosswalks in lockers; shapes on CDN. */
export interface GeorefCatalogV2 {
  packageId: 'georef-conus';
  version: 2;
  description: string;
  geokit: string;
  lockerKeys: {
    catalog: string;
    crosswalks: string;
    dmaPmtiles?: string;
    dmaPmtilesShard?: string;
  };
  /** Locker-hosted vector tiles (entitled via geo-catalog). */
  lockerShapes?: string[];
  /** CDN path templates (Globe CDN namespace). */
  cdn: {
    countiesAll: string;
    countyByFips: string;
    statesIndex: string;
  };
  crosswalks: string[];
  /** CDN layer ids (not locker item keys). */
  shapes: string[];
  syncShard: { resolution: number; cells: number };
  meta: GeorefCatalogMeta;
}

/** geo-catalog only: menu + H3→region index; geo payloads live in geo-region-{id}. */
export interface GeorefCatalogV3 {
  packageId: 'georef-conus';
  version: 3;
  description: string;
  geokit: string;
  regions: string[];
  lockerKeys: {
    catalog: string;
    crosswalks: string;
    h3RegionIndex: string;
    dmaMarketsIndex: string;
    regionLocker: string;
    dmaPmtiles: string;
  };
  cdn: GeorefCatalogV2['cdn'];
  crosswalks: string[];
  shapes: string[];
  syncShard: { resolution: number; cells: number };
  meta: GeorefCatalogMeta;
}

export type GeorefCatalog = GeorefCatalogV1 | GeorefCatalogV2 | GeorefCatalogV3;

export interface DemographicsCatalogV1 {
  packageId: 'demographics-conus';
  version: number;
  description: string;
  dependsOn: ['georef-conus'];
  geokit: string;
  /** Primary delivery unit for publish + manifest resolution. */
  deliveryUnit: 'dma' | 'admin1';
  lockerKeys: {
    catalog: string;
    market: string;
    cell: string;
    state?: string;
  };
  states?: string[];
  stateZipCount?: Record<string, number>;
  markets: Record<string, number>;
  marketCells: Record<string, string[]>;
  marketCount: number;
  cellCount: number;
  zipCount: number;
  missingShard: number;
}
