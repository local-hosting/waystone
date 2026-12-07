/**
 * Export DMA boundaries as H3 r2 spatial clusters on Globe CDN.
 * Each shard: `/country/us/dma/r2/{cellId}.json` — DMA polygons indexed to that r2 cell.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { compactH3CellId, globeDmaR2ClusterUrl, globeDmaR2IndexUrl } from '../../../app/paths-node.js';
import { listNielsenDmaShapes, type NielsenDmaShape } from '../../adapters/nielsen/export.js';
import { nielsenAdapterPaths } from '../../adapters/nielsen/paths.js';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { ensureDir, readJson, writeJson } from '../../src/fs/io.js';
import { PLATFORM_H3_RESOLUTION } from '../../src/h3-resolution.js';

export type DmaR2ClusterIndexEntry = {
  cellId: string;
  url: string;
  marketCount: number;
  bytes: number;
  markets: string[];
};

export type DmaR2ClusterIndex = {
  version: 1;
  resolution: number;
  clusters: 'h3-r2';
  entries: DmaR2ClusterIndexEntry[];
};

export type DmaR2ClusterExportResult = {
  clusterCount: number;
  marketCount: number;
  indexUrl: string;
  entries: DmaR2ClusterIndexEntry[];
  skipped: boolean;
};

function invertMarketCells(
  marketCells: Record<string, string[]>
): Map<string, Set<string>> {
  const cellToDmas = new Map<string, Set<string>>();
  for (const [dmaSlug, cells] of Object.entries(marketCells)) {
    const slug = dmaSlug.trim().toLowerCase();
    if (!slug) continue;
    for (const cell of cells) {
      const cellId = compactH3CellId(cell);
      if (!cellId) continue;
      const bucket = cellToDmas.get(cellId) ?? new Set<string>();
      bucket.add(slug);
      cellToDmas.set(cellId, bucket);
    }
  }
  return cellToDmas;
}

function shapeBySlug(shapes: readonly NielsenDmaShape[]): Map<string, NielsenDmaShape> {
  return new Map(shapes.map((shape) => [shape.slug.toLowerCase(), shape]));
}

function buildClusterCollection(
  cellId: string,
  dmaSlugs: Iterable<string>,
  shapes: Map<string, NielsenDmaShape>
): FeatureCollection {
  const features: Feature[] = [];
  for (const slug of dmaSlugs) {
    const shape = shapes.get(slug.toLowerCase());
    if (!shape) continue;
    features.push({
      type: 'Feature',
      id: shape.slug,
      properties: {
        slug: shape.slug,
        name: shape.name,
        h3Cell: cellId,
        res: PLATFORM_H3_RESOLUTION,
      },
      geometry: shape.geometry as Geometry,
    });
  }
  return { type: 'FeatureCollection', features };
}

export function exportDmaR2Clusters(options: {
  destDir: string;
  sourceDir?: string;
  marketCellsSrc?: string;
  marketCells?: Record<string, string[]>;
  dryRun?: boolean;
}): DmaR2ClusterExportResult {
  const destDir = options.destDir;
  const sourceDir = options.sourceDir ?? nielsenAdapterPaths.data;
  const marketCellsPath =
    options.marketCellsSrc ??
    path.join(censusAdapterPaths.demographicsBuild, 'market-cells.json');
  const dryRun = options.dryRun ?? false;
  const indexUrl = globeDmaR2IndexUrl();

  let marketCells = options.marketCells;
  if (!marketCells) {
    if (!fs.existsSync(marketCellsPath)) {
      return {
        clusterCount: 0,
        marketCount: 0,
        indexUrl,
        entries: [],
        skipped: true,
      };
    }
    marketCells = readJson<Record<string, string[]>>(marketCellsPath);
  }

  const shapes = listNielsenDmaShapes(sourceDir);
  if (shapes.length === 0) {
    throw new Error('dma r2 export: no Nielsen DMA shapes');
  }

  const shapeMap = shapeBySlug(shapes);
  const cellToDmas = invertMarketCells(marketCells);
  const r2Dir = path.join(destDir, 'r2');

  if (!dryRun) {
    if (fs.existsSync(r2Dir)) fs.rmSync(r2Dir, { recursive: true, force: true });
    ensureDir(r2Dir);
  }

  const entries: DmaR2ClusterIndexEntry[] = [];
  const sortedCells = [...cellToDmas.keys()].sort();

  for (const cellId of sortedCells) {
    const dmaSlugs = cellToDmas.get(cellId);
    if (!dmaSlugs?.size) continue;
    const collection = buildClusterCollection(cellId, dmaSlugs, shapeMap);
    if (collection.features.length === 0) continue;

    const filePath = path.join(r2Dir, `${cellId}.json`);
    const payload = `${JSON.stringify(collection)}\n`;
    const bytes = Buffer.byteLength(payload, 'utf8');
    if (!dryRun) {
      writeJson(filePath, collection);
    }

    entries.push({
      cellId,
      url: globeDmaR2ClusterUrl(cellId),
      marketCount: collection.features.length,
      bytes,
      markets: [...dmaSlugs].sort(),
    });
  }

  const index: DmaR2ClusterIndex = {
    version: 1,
    resolution: PLATFORM_H3_RESOLUTION,
    clusters: 'h3-r2',
    entries,
  };

  if (!dryRun) {
    writeJson(path.join(r2Dir, 'index.json'), index);
  }

  const marketCount = new Set(
    entries.flatMap((entry) => {
      const slugs = cellToDmas.get(entry.cellId);
      return slugs ? [...slugs] : [];
    })
  ).size;

  return {
    clusterCount: entries.length,
    marketCount,
    indexUrl,
    entries,
    skipped: false,
  };
}
