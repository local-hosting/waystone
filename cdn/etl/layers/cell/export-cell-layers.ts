/**
 * Export H3 cell geometry (county + DMA) into tier shards `/h3/r{resolution}/{cellId}.json`,
 * merged with ZIP crosswalk data when both exist for the same cell.
 */

import * as fs from 'fs';
import * as path from 'path';
import { latLngToCell, polygonToCells } from 'h3-js';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { CellLayerBundleV1, CellLayerId } from '../../../app/types/cell-layers.js';
import {
  compactH3CellId,
  globeH3CatalogUrl,
} from '../../../app/paths-node.js';
import { listNielsenDmaShapes, type NielsenDmaShape } from '../../adapters/nielsen/export.js';
import { nielsenAdapterPaths } from '../../adapters/nielsen/paths.js';
import { readDmaRegionMap, type DmaRegionMap } from '../../src/crosswalk/dma-region.js';
import { PLATFORM_H3_HERO_RESOLUTION, PLATFORM_H3_RESOLUTION } from '../../src/h3-resolution.js';
import { ensureDir, isDestOlderThan, readJson, writeJson, writeJsonIfStale } from '../../src/fs/io.js';
import type { CountyFeature } from '../../src/types/county-feature.js';
import { toCdnCountyCollection } from '../county/county-cdn-feature.js';
import { createProgressBar, progressEnabled } from '../../src/cli/progress.js';
import { pruneStaleH3CellBundlesFromCatalog, pruneStaleH3LayersDir } from '../../core/crosswalk/prune-crosswalk-dist.js';
export const COUNTY_H3_CLUSTER_RESOLUTIONS = [3, 4] as const;

export const CELL_LAYER_EXPORT_RESOLUTIONS = [
  PLATFORM_H3_HERO_RESOLUTION,
  PLATFORM_H3_RESOLUTION,
  2,
  ...COUNTY_H3_CLUSTER_RESOLUTIONS,
] as const;

function pushFeatureToCell<T extends Feature>(
  byCell: Map<string, T[]>,
  cellId: string,
  feature: T,
  featureKey: (feature: T) => string | null
): void {
  if (!cellId) return;
  const bucket = byCell.get(cellId) ?? [];
  const key = featureKey(feature);
  if (key && bucket.some((existing) => featureKey(existing) === key)) return;
  bucket.push(feature);
  byCell.set(cellId, bucket);
}

export type H3GeometryCatalogV1 = {
  version: 1;
  countyMinZoom: number;
  keys: CellLayerId[];
  resolutions: number[];
  bundleCount: number;
};

function writeCellGeometryTierShard(
  destRoot: string,
  bundle: CellLayerBundleV1,
  sourceMtimeMs: number
): string {
  const cellId = compactH3CellId(bundle.cellId) ?? bundle.cellId;
  const resolution = bundle.resolution;
  const tierDir = path.join(destRoot, 'h3', `r${resolution}`);
  ensureDir(tierDir);
  const shardPath = path.join(tierDir, `${cellId}.json`);

  const existing = fs.existsSync(shardPath)
    ? readJson<{
        zips?: string[];
        county?: FeatureCollection;
        dma?: FeatureCollection;
      }>(shardPath)
    : null;

  const shard = {
    version: 2,
    resolution,
    cellId,
    ...(existing?.zips ? { zips: existing.zips } : {}),
    ...(bundle.layers.county ? { county: bundle.layers.county } : {}),
    ...(bundle.layers.dma ? { dma: bundle.layers.dma } : {}),
  };

  if (sourceMtimeMs > 0) {
    writeJsonIfStale(shardPath, shard, sourceMtimeMs);
  } else {
    writeJson(shardPath, shard);
  }

  return shardPath;
}

function writeH3GeometryCatalog(
  destRoot: string,
  geometry: H3GeometryCatalogV1,
  sourceMtimeMs: number
): void {
  const catalogPath = path.join(destRoot, 'h3', 'index.json');
  const existing = fs.existsSync(catalogPath)
    ? readJson<Record<string, unknown>>(catalogPath)
    : { version: 2, tiers: [] };
  existing.geometry = geometry;
  if (sourceMtimeMs > 0) {
    writeJsonIfStale(catalogPath, existing, sourceMtimeMs);
  } else {
    writeJson(catalogPath, existing);
  }
}

type RingBounds = {
  west: number;
  south: number;
  east: number;
  north: number;
};

function ringBoundsFromCoordinates(coordinates: number[][][]): RingBounds | null {
  const outer = coordinates[0];
  if (!outer?.length) return null;

  let south = 90;
  let north = -90;
  let west = 180;
  let east = -180;

  for (const pair of outer) {
    const lng = pair[0];
    const lat = pair[1];
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
    south = Math.min(south, lat);
    north = Math.max(north, lat);
    west = Math.min(west, lng);
    east = Math.max(east, lng);
  }

  if (south > north || west > east) return null;
  return { west, south, east, north };
}

function bboxPolygonFromBounds(bounds: RingBounds): number[][][] {
  const { west, south, east, north } = bounds;
  return [
    [
      [west, south],
      [east, south],
      [east, north],
      [west, north],
      [west, south],
    ],
  ];
}

function addCellIds(cells: Set<string>, indices: readonly string[]): void {
  for (const cell of indices) {
    const id = compactH3CellId(cell);
    if (id) cells.add(id);
  }
}

/** Tessellate one polygon ring-set; fall back to per-part bbox when h3-js returns no cells. */
function tessellateRingSet(coordinates: number[][][], resolution: number): string[] {
  try {
    const fromPolygon = polygonToCells(coordinates, resolution, true);
    if (fromPolygon.length > 0) return fromPolygon;
  } catch {
    /* fall through */
  }

  const bounds = ringBoundsFromCoordinates(coordinates);
  if (!bounds) return [];

  try {
    const fromBounds = polygonToCells(bboxPolygonFromBounds(bounds), resolution, true);
    if (fromBounds.length > 0) return fromBounds;
  } catch {
    /* fall through */
  }

  return [];
}

function geometryToH3Cells(geometry: Geometry, resolution: number): Set<string> {
  const cells = new Set<string>();

  const addFromRingSet = (coordinates: number[][][]): void => {
    addCellIds(cells, tessellateRingSet(coordinates, resolution));
  };

  if (geometry.type === 'Polygon') {
    addFromRingSet(geometry.coordinates);
  } else if (geometry.type === 'MultiPolygon') {
    for (const polygon of geometry.coordinates) {
      addFromRingSet(polygon);
    }
  }

  if (cells.size > 0) return cells;

  const centroid = featureCentroid(geometry);
  if (centroid) {
    const [lng, lat] = centroid;
    const id = compactH3CellId(latLngToCell(lat, lng, resolution));
    if (id) cells.add(id);
  }

  return cells;
}

export function groupCountyFeaturesByH3Cell(
  features: CountyFeature[],
  resolution: number
): Map<string, CountyFeature[]> {
  const byCell = new Map<string, CountyFeature[]>();
  for (const feature of features) {
    if (!feature.geometry) continue;
    const fips = feature.properties?.fips?.trim() ?? null;
    for (const cellId of geometryToH3Cells(feature.geometry, resolution)) {
      pushFeatureToCell(byCell, cellId, feature, (candidate) =>
        candidate.properties?.fips?.trim() ?? null
      );
    }
  }
  return byCell;
}

export type CellLayerExportResult = {
  bundleCount: number;
  totalBytes: number;
  catalogUrl: string;
  preserved?: boolean;
};

function featureCentroid(geometry: Geometry | null | undefined): [number, number] | null {
  if (!geometry || geometry.type === 'GeometryCollection') return null;
  let sumLng = 0;
  let sumLat = 0;
  let n = 0;
  const walk = (node: unknown): void => {
    if (!Array.isArray(node)) return;
    if (typeof node[0] === 'number' && typeof node[1] === 'number') {
      sumLng += node[0];
      sumLat += node[1];
      n += 1;
      return;
    }
    for (const child of node) walk(child);
  };
  walk((geometry as { coordinates?: unknown }).coordinates);
  return n > 0 ? [sumLng / n, sumLat / n] : null;
}

export function groupDmaFeaturesByH3Cell(
  shapes: readonly NielsenDmaShape[],
  dmaRegionMap: DmaRegionMap,
  resolution: number
): Map<string, Feature[]> {
  const byCell = new Map<string, Feature[]>();
  for (const shape of shapes) {
    const geometry = shape.geometry as Geometry;
    if (!geometry) continue;
    const region = dmaRegionMap[shape.slug.trim().toLowerCase()] ?? 'unknown';
    const feature: Feature = {
      type: 'Feature',
      id: shape.slug,
      properties: { slug: shape.slug, name: shape.name, region },
      geometry,
    };
    for (const cellId of geometryToH3Cells(geometry, resolution)) {
      pushFeatureToCell(byCell, cellId, feature, (candidate) =>
        String((candidate.properties as { slug?: string } | null)?.slug ?? '').trim().toLowerCase() || null
      );
    }
  }
  return byCell;
}

function emptyCollection(): FeatureCollection {
  return { type: 'FeatureCollection', features: [] };
}

export function exportCellLayerBundles(options: {
  destRoot: string;
  countyFeatures: CountyFeature[];
  dmaSourceDir?: string;
  dmaRegionMap?: DmaRegionMap;
  resolutions?: readonly number[];
  sourceMtimeMs?: number;
}): CellLayerExportResult {
  const destRoot = options.destRoot;
  const resolutions = options.resolutions ?? CELL_LAYER_EXPORT_RESOLUTIONS;
  const dmaSourceDir = options.dmaSourceDir ?? nielsenAdapterPaths.data;
  const dmaRegionMap = options.dmaRegionMap ?? readDmaRegionMap();
  const dmaShapes = fs.existsSync(dmaSourceDir) ? listNielsenDmaShapes(dmaSourceDir) : [];
  const catalogPath = path.join(destRoot, 'h3', 'index.json');
  const sourceMtimeMs = options.sourceMtimeMs ?? 0;
  if (sourceMtimeMs > 0 && fs.existsSync(catalogPath) && !isDestOlderThan(catalogPath, sourceMtimeMs)) {
    const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as {
      geometry?: { bundleCount?: number };
    };
    const bundleCount = catalog.geometry?.bundleCount ?? 0;
    pruneStaleH3CellBundlesFromCatalog(destRoot);
    pruneStaleH3LayersDir(destRoot);
    if (bundleCount > 0) {
      return {
        bundleCount,
        totalBytes: fs.statSync(catalogPath).size,
        catalogUrl: globeH3CatalogUrl(),
        preserved: true,
      };
    }
  }

  const h3Dir = path.join(destRoot, 'h3');
  ensureDir(h3Dir);

  let bundleCount = 0;
  let totalBytes = 0;
  const written = new Set<string>();
  const countyTessellationBar =
    options.countyFeatures.length > 0 && progressEnabled()
      ? createProgressBar({
          label: 'cell layers tessellate',
          total: resolutions.length,
          mode: 'count',
        })
      : null;

  const cellBundlesByResolution = new Map<
    number,
    { countyByCell: Map<string, CountyFeature[]>; dmaByCell: Map<string, Feature[]> }
  >();

  for (const resolution of resolutions) {
    const countyByCell =
      resolution >= 3
        ? groupCountyFeaturesByH3Cell(options.countyFeatures, resolution)
        : new Map<string, CountyFeature[]>();
    const dmaByCell = groupDmaFeaturesByH3Cell(dmaShapes, dmaRegionMap, resolution);
    cellBundlesByResolution.set(resolution, { countyByCell, dmaByCell });
    if (countyTessellationBar) countyTessellationBar.tick(1);
  }

  if (countyTessellationBar) {
    countyTessellationBar.done(`${resolutions.length} resolutions`);
  }

  const allCellIds = new Set<string>();
  for (const { countyByCell, dmaByCell } of cellBundlesByResolution.values()) {
    for (const cellId of countyByCell.keys()) allCellIds.add(cellId);
    for (const cellId of dmaByCell.keys()) allCellIds.add(cellId);
  }
  const sortedCellIds = [...allCellIds].sort();
  const bundleBar =
    sortedCellIds.length > 0 && progressEnabled()
      ? createProgressBar({
          label: 'cell layer bundles',
          total: sortedCellIds.length,
          mode: 'count',
        })
      : null;

  for (let cellIndex = 0; cellIndex < sortedCellIds.length; cellIndex++) {
    const cellId = sortedCellIds[cellIndex]!;

    let countyFeatures: CountyFeature[] = [];
    let dmaFeatures: Feature[] = [];
    let resolution = resolutions[0] ?? PLATFORM_H3_RESOLUTION;
    for (const res of resolutions) {
      const buckets = cellBundlesByResolution.get(res);
      if (!buckets) continue;
      const county = buckets.countyByCell.get(cellId) ?? [];
      const dma = buckets.dmaByCell.get(cellId) ?? [];
      if (county.length > 0 || dma.length > 0) {
        countyFeatures = county;
        dmaFeatures = dma;
        resolution = res;
        break;
      }
    }

    if (countyFeatures.length === 0 && dmaFeatures.length === 0) continue;

    const tierKey = `r${resolution}/${cellId}`;
    if (written.has(tierKey)) continue;

    const layers: Partial<Record<CellLayerId, FeatureCollection>> = {};
    if (countyFeatures.length > 0) {
      layers.county = toCdnCountyCollection(countyFeatures);
    }
    if (dmaFeatures.length > 0) {
      layers.dma = { type: 'FeatureCollection', features: dmaFeatures };
    }

    const bundle: CellLayerBundleV1 = {
      version: 1,
      cellId,
      resolution,
      layers,
    };

    const filePath = writeCellGeometryTierShard(destRoot, bundle, sourceMtimeMs);
    written.add(tierKey);
    bundleCount += 1;
    totalBytes += fs.statSync(filePath).size;
    if (bundleBar) bundleBar.set(cellIndex + 1);
  }

  if (bundleBar) bundleBar.done(`${bundleCount.toLocaleString()} bundles`);

  const geometryCatalog: H3GeometryCatalogV1 = {
    version: 1,
    countyMinZoom: 7,
    keys: ['county', 'dma'],
    resolutions: [...resolutions],
    bundleCount,
  };
  writeH3GeometryCatalog(destRoot, geometryCatalog, sourceMtimeMs);

  pruneStaleH3CellBundlesFromCatalog(destRoot);
  pruneStaleH3LayersDir(destRoot);

  return {
    bundleCount,
    totalBytes,
    catalogUrl: globeH3CatalogUrl(),
  };
}
