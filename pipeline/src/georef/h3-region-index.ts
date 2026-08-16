/**
 * H3 r5 compact cell → geo-region locker id (for geo-catalog index item).
 */

import * as fs from 'fs';
import * as path from 'path';
import { readJson } from '../fs/io.js';
import { DEMOGRAPHICS_BUILD, GEOREF_BUILD } from '../repo-paths.js';
import { compactH3CellId } from '../lockers/h3-cell-id.js';
import type { DemographicsCatalogV1 } from '../lockers/types/catalog.js';
import { PLATFORM_LOCKER_KEYS } from '../lockers/constants.js';
import type { GeorefUsRegionId } from '../types/georef-regions.js';
import { readDmaRegionMap } from './dma-region.js';

export type GeorefH3RegionIndex = {
  resolution: number;
  cellCount: number;
  map: Record<string, GeorefUsRegionId>;
};

export function buildH3RegionIndex(options?: {
  dmaRegionMap?: Record<string, GeorefUsRegionId>;
}): GeorefH3RegionIndex {
  const dmaRegion = options?.dmaRegionMap ?? readDmaRegionMap();
  const catalogPath = path.join(DEMOGRAPHICS_BUILD, 'catalog.json');
  if (!fs.existsSync(catalogPath)) {
    throw new Error('missing demographics catalog at ' + catalogPath);
  }
  const censusCatalog = readJson<DemographicsCatalogV1>(catalogPath);
  const map: Record<string, GeorefUsRegionId> = {};

  for (const [dmaSlug, cells] of Object.entries(censusCatalog.marketCells ?? {})) {
    const region = dmaRegion[dmaSlug];
    if (!region) continue;
    for (const cell of cells) {
      map[compactH3CellId(cell)] = region;
    }
  }

  return {
    resolution: censusCatalog.resolution ?? 1,
    cellCount: Object.keys(map).length,
    map,
  };
}

export function georefH3RegionIndexItem(index: GeorefH3RegionIndex): {
  key: string;
  value: GeorefH3RegionIndex;
} {
  return { key: PLATFORM_LOCKER_KEYS.georefH3RegionIndex, value: index };
}
