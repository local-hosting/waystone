/**
 * Export DMA boundaries grouped by US_MAP_REGIONS macro-region.
 * Index: `/country/us/dma/regions/index.json` — viewport routing + admin color catalog.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import {
  globeDmaRegionIndexUrl,
  globeDmaRegionShardUrl,
} from '../../../app/paths-node.js';
import { listNielsenDmaShapes } from '../../adapters/nielsen/export.js';
import { nielsenAdapterPaths } from '../../adapters/nielsen/paths.js';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { readDmaRegionMap, type DmaRegionMap } from '../../src/crosswalk/dma-region.js';
import { buildRegionShapeCollection } from '../province/build-region-geo.js';
import { placeGeometryBbox } from '../city/place-cdn-feature.js';
import { ensureDir, maxSourceMtimeMs, readJson, writeJsonIfStale } from '../../src/fs/io.js';
import { compactH3CellId } from '@local-hosting/waystone/h3';
import { PLATFORM_H3_RESOLUTION } from '../../src/h3-resolution.js';
import { US_MAP_REGIONS } from '../../src/types/us-map-regions.js';

export type DmaRegionClusterIndexEntry = {
  regionId: string;
  url: string;
  marketCount: number;
  bytes?: number;
  markets?: string[];
  bbox?: [number, number, number, number];
};

export type DmaRegionClusterIndex = {
  version: 1;
  regions: string;
  resolution: number;
  entries: DmaRegionClusterIndexEntry[];
  h3CellRegions: Record<string, string>;
};

export type DmaRegionClusterExportResult = {
  regionCount: number;
  marketCount: number;
  indexUrl: string;
  entries: DmaRegionClusterIndexEntry[];
  skipped: boolean;
};

function mergeBbox(
  acc: [number, number, number, number] | null,
  next: [number, number, number, number]
): [number, number, number, number] {
  if (!acc) return next;
  return [
    Math.min(acc[0], next[0]),
    Math.min(acc[1], next[1]),
    Math.max(acc[2], next[2]),
    Math.max(acc[3], next[3]),
  ];
}

function collectionBbox(collection: FeatureCollection): [number, number, number, number] | null {
  let bbox: [number, number, number, number] | null = null;
  for (const feature of collection.features) {
    const geom = feature.geometry;
    if (!geom || (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) continue;
    const part = placeGeometryBbox(geom as Polygon | MultiPolygon);
    if (part) bbox = mergeBbox(bbox, part);
  }
  return bbox;
}

function buildH3CellRegions(
  marketCells: Record<string, string[]>,
  dmaRegionMap: DmaRegionMap
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const [dmaSlug, cells] of Object.entries(marketCells)) {
    const region = dmaRegionMap[dmaSlug.trim().toLowerCase()];
    if (!region) continue;
    for (const cell of cells) {
      map[compactH3CellId(cell)] = region;
    }
  }
  return map;
}

export function exportDmaRegionClusters(options: {
  destDir: string;
  dmaRegionMap?: DmaRegionMap;
  sourceDir?: string;
  marketCellsSrc?: string;
  marketCells?: Record<string, string[]>;
  dryRun?: boolean;
}): DmaRegionClusterExportResult {
  const destDir = options.destDir;
  const dryRun = options.dryRun ?? false;
  const dmaRegionMap = options.dmaRegionMap ?? readDmaRegionMap();
  const indexUrl = globeDmaRegionIndexUrl();
  const regionsDir = path.join(destDir, 'regions');
  const sourceDir = options.sourceDir ?? nielsenAdapterPaths.data;

  const marketCellsPath =
    options.marketCellsSrc ??
    path.join(censusAdapterPaths.demographicsBuild, 'market-cells.json');

  let marketCells = options.marketCells;
  if (!marketCells && fs.existsSync(marketCellsPath)) {
    marketCells = readJson<Record<string, string[]>>(marketCellsPath);
  }

  const shapes = listNielsenDmaShapes(sourceDir);
  if (shapes.length === 0) {
    throw new Error('dma region export: no Nielsen DMA shapes');
  }

  const dmaSourcePaths = fs.existsSync(sourceDir)
    ? fs
        .readdirSync(sourceDir)
        .filter((name) => name.endsWith('.json') && name !== 'index.json')
        .map((name) => path.join(sourceDir, name))
    : [];
  const sourceMtimeMs = maxSourceMtimeMs(...dmaSourcePaths, marketCellsPath);

  if (!dryRun) {
    ensureDir(regionsDir);
  }

  const entries: DmaRegionClusterIndexEntry[] = [];

  for (const regionId of US_MAP_REGIONS) {
    const collection = buildRegionShapeCollection(regionId, dmaRegionMap, sourceDir);
    if (collection.features.length === 0) continue;

    const markets = collection.features
      .map((feature) =>
        String((feature.properties as { slug?: string })?.slug ?? feature.id ?? '')
          .trim()
          .toLowerCase()
      )
      .filter(Boolean)
      .sort();

    const filePath = path.join(regionsDir, `${regionId}.json`);
    const payload = `${JSON.stringify(collection)}\n`;
    const bytes = Buffer.byteLength(payload, 'utf8');
    const bbox = collectionBbox(collection);

    if (!dryRun) {
      writeJsonIfStale(filePath, collection, sourceMtimeMs);
    }

    const entry: DmaRegionClusterIndexEntry = {
      regionId,
      url: globeDmaRegionShardUrl(regionId),
      marketCount: markets.length,
      bytes,
      markets,
    };
    if (bbox) entry.bbox = bbox;
    entries.push(entry);
  }

  const index: DmaRegionClusterIndex = {
    version: 1,
    regions: 'us-map',
    resolution: PLATFORM_H3_RESOLUTION,
    entries,
    h3CellRegions: marketCells ? buildH3CellRegions(marketCells, dmaRegionMap) : {},
  };

  if (!dryRun) {
    writeJsonIfStale(path.join(regionsDir, 'index.json'), index, sourceMtimeMs);
  }

  const marketCount = new Set(entries.flatMap((entry) => entry.markets ?? [])).size;

  return {
    regionCount: entries.length,
    marketCount,
    indexUrl,
    entries,
    skipped: false,
  };
}
