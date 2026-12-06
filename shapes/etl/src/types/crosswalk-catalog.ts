/** CDN-only crosswalk catalog written to `build/catalog.json` — no locker keys. */

export type CrosswalkCatalogMeta = {
  h3R5Resolution: number;
  h3R4Resolution: number;
  h3R5CellCount: number;
  h3R4CellCount: number;
  zipCount: number;
  zipH3Index: string;
};

/** CDN-only geo-catalog — locker indexes live in waystone-feeds. */
export interface CrosswalkCatalogV3 {
  packageId: 'us-crosswalk';
  version: 4;
  description: string;
  waystone: string;
  regions: string[];
  dependsOn?: string[];
  cdn: {
    countiesAll: string;
    countyByFips: string;
    statesIndex: string;
    zipH3Index: string;
    crosswalkByStem: string;
    cellCrosswalkIndex: string;
  };
  crosswalks: string[];
  shapes: string[];
  syncShard: { resolution: number; cells: number };
  meta: CrosswalkCatalogMeta;
}
