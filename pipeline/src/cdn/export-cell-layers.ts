/**
 * Export unified H3 cell layer bundles for viewport map loads.
 * `/cell/{cellId}.json` with `layers.county` and `layers.dma`.
 */

import * as fs from 'fs';
import * as path from 'path';
import { latLngToCell, polygonToCells } from 'h3-js';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { CellLayerBundleV1, CellLayerCatalogV1, CellLayerId } from '@corio-platforms/globe-static/types/cell-layers';
import {
  compactH3CellId,
  globeCellLayerCatalogUrl,
} from '@corio-platforms/globe-static/paths/node';
import { listNielsenDmaShapes, type NielsenDmaShape } from '../../adapters/nielsen/export.js';
import { nielsenAdapterPaths } from '../../adapters/nielsen/paths.js';
import { readDmaRegionMap, type DmaRegionMap } from '../georef/dma-region.js';
import { PLATFORM_H3_RESOLUTION } from '../h3-resolution.js';
import { ensureDir, writeJson } from '../fs/io.js';
import type { CountyFeature } from '../types/county-feature.js';
import { toCdnCountyCollection } from './county-cdn-feature.js';
export const COUNTY_H3_CLUSTER_RESOLUTIONS = [3, 4] as const;

export const CELL_LAYER_EXPORT_RESOLUTIONS = [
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
}): CellLayerExportResult {
  const destRoot = options.destRoot;
  const resolutions = options.resolutions ?? CELL_LAYER_EXPORT_RESOLUTIONS;
  const dmaSourceDir = options.dmaSourceDir ?? nielsenAdapterPaths.data;
  const dmaRegionMap = options.dmaRegionMap ?? readDmaRegionMap();
  const dmaShapes = fs.existsSync(dmaSourceDir) ? listNielsenDmaShapes(dmaSourceDir) : [];

  const cellDir = path.join(destRoot, 'cell');
  ensureDir(cellDir);
  ensureDir(path.join(cellDir, 'layers'));

  let bundleCount = 0;
  let totalBytes = 0;
  const written = new Set<string>();
  const publishedCellIds: string[] = [];

  for (const resolution of resolutions) {
    const countyByCell =
      resolution >= 3
        ? groupCountyFeaturesByH3Cell(options.countyFeatures, resolution)
        : new Map<string, CountyFeature[]>();
    const dmaByCell = groupDmaFeaturesByH3Cell(dmaShapes, dmaRegionMap, resolution);
    const cellIds = new Set<string>([...countyByCell.keys(), ...dmaByCell.keys()]);

    for (const cellId of [...cellIds].sort()) {
      const key = `${cellId}.json`;
      if (written.has(key)) continue;

      const countyFeatures = countyByCell.get(cellId) ?? [];
      const dmaFeatures = dmaByCell.get(cellId) ?? [];
      if (countyFeatures.length === 0 && dmaFeatures.length === 0) continue;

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

      const filePath = path.join(cellDir, `${cellId}.json`);
      writeJson(filePath, bundle);
      written.add(key);
      publishedCellIds.push(cellId);
      bundleCount += 1;
      totalBytes += fs.statSync(filePath).size;
    }
  }

  const catalog: CellLayerCatalogV1 = {
    version: 1,
    urlPattern: '/cell/{cellId}.json',
    queryLayers: ['county', 'dma'],
    layerKeys: ['county', 'dma'],
    resolutions: [...resolutions],
    countyMinZoom: 7,
    count: bundleCount,
    cellIds: [...new Set(publishedCellIds)].sort(),
  };
  writeJson(path.join(cellDir, 'layers', 'index.json'), catalog);

  return {
    bundleCount,
    totalBytes,
    catalogUrl: globeCellLayerCatalogUrl(),
  };
}
