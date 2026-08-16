/**
 * Per-region DMA shapes + PMTiles for geo-region-{id} lockers.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { execFileSync } from 'child_process';
import { listNielsenDmaShapes } from '../../adapters/nielsen/export.js';
import { nielsenAdapterPaths } from '../../adapters/nielsen/paths.js';
import { georefRegionLockerName, georefShapeLockerKey } from '../lockers/constants.js';
import type { GeorefUsRegionId } from '../types/georef-regions.js';
import type { GeorefDmaPmtilesBuilt } from '../types/georef-dma-pmtiles.js';
import {
  DMA_PMTILES_MAX_ZOOM,
  DMA_PMTILES_MIN_ZOOM,
  resolveTippecanoeBin,
} from './build-dma-pmtiles.js';
import { GEOREF_DMA_PMTILES_LAYER } from '../types/georef-dma-pmtiles.js';
import {
  assertPmtilesShardItemsFit,
  georefDmaPmtilesCatalogItem,
  georefDmaPmtilesShardItems,
  splitPmtilesIntoParts,
} from './dma-pmtiles-shard.js';
import type { DmaRegionMap } from '../georef/dma-region.js';
import type { LockerItemEntry } from './read-build.js';

export type RegionGeoBuilt = {
  regionId: GeorefUsRegionId;
  shapes: FeatureCollection;
  pmtiles?: GeorefDmaPmtilesBuilt;
  warning?: string;
};

export function dmaSlugsForRegion(
  regionId: GeorefUsRegionId,
  dmaRegionMap: DmaRegionMap
): string[] {
  return Object.entries(dmaRegionMap)
    .filter(([, region]) => region === regionId)
    .map(([slug]) => slug)
    .sort();
}

export function buildRegionShapeCollection(
  regionId: GeorefUsRegionId,
  dmaRegionMap: DmaRegionMap,
  sourceDir = nielsenAdapterPaths.data
): FeatureCollection {
  const slugs = new Set(dmaSlugsForRegion(regionId, dmaRegionMap));
  const shapes = listNielsenDmaShapes(sourceDir);
  const features: Feature[] = shapes
    .filter((s) => slugs.has(s.slug))
    .map((shape) => ({
      type: 'Feature' as const,
      id: shape.slug,
      properties: { slug: shape.slug, name: shape.name, region: regionId },
      geometry: shape.geometry as Geometry,
    }));
  return { type: 'FeatureCollection', features };
}

export function buildRegionPmtiles(
  collection: FeatureCollection,
  regionId: GeorefUsRegionId
): { built?: GeorefDmaPmtilesBuilt; warning?: string } {
  if (collection.features.length === 0) {
    return { warning: 'no features' };
  }
  const tippecanoe = resolveTippecanoeBin();
  if (!tippecanoe) {
    return { warning: 'tippecanoe not found' };
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `corio-region-pmtiles-${regionId}-`));
  const inputPath = path.join(tmpDir, 'dma.geojson');
  const outputPath = path.join(tmpDir, 'dma.pmtiles');
  try {
    fs.writeFileSync(inputPath, `${JSON.stringify(collection)}\n`, 'utf8');
    execFileSync(
      tippecanoe,
      [
        '-o', outputPath,
        '-l', GEOREF_DMA_PMTILES_LAYER,
        '--force',
        `-Z${DMA_PMTILES_MIN_ZOOM}`,
        `-z${DMA_PMTILES_MAX_ZOOM}`,
        '--use-attribute-for-id=slug',
        // Preserve contiguous DMA coverage — drop/coalesce flags leave tile gaps.
        '--detect-shared-borders',
        '--no-simplification-of-shared-nodes',
        '--no-line-simplification',
        '--coalesce-densest-as-needed=false',
        '--drop-densest-as-needed=false',
        inputPath,
      ],
      { stdio: 'pipe' }
    );
    const bytes = fs.readFileSync(outputPath);
    return {
      built: splitPmtilesIntoParts(bytes, {
        minzoom: DMA_PMTILES_MIN_ZOOM,
        maxzoom: DMA_PMTILES_MAX_ZOOM,
        featureCount: collection.features.length,
      }, { lockerName: georefRegionLockerName(regionId) }),
    };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export function buildRegionGeo(
  regionId: GeorefUsRegionId,
  dmaRegionMap: DmaRegionMap,
  options: { skipTiles?: boolean } = {}
): RegionGeoBuilt {
  const shapes = buildRegionShapeCollection(regionId, dmaRegionMap);
  if (shapes.features.length === 0) {
    return { regionId, shapes, warning: 'no DMA shapes for region' };
  }
  if (options.skipTiles) {
    return { regionId, shapes };
  }
  const tiles = buildRegionPmtiles(shapes, regionId);
  return { regionId, shapes, pmtiles: tiles.built, warning: tiles.warning };
}

export function regionLockerItems(
  built: RegionGeoBuilt,
  resolve?: { lockerDid?: string; gatewayUrl?: string }
): LockerItemEntry[] {
  const items: LockerItemEntry[] = [
    {
      key: georefShapeLockerKey(`dma/regions/${built.regionId}`),
      value: built.shapes,
    },
  ];
  if (built.pmtiles) {
    const parts = georefDmaPmtilesShardItems(built.pmtiles);
    assertPmtilesShardItemsFit(parts);
    items.push(georefDmaPmtilesCatalogItem(built.pmtiles, resolve));
    items.push(...parts);
  }
  return items;
}
