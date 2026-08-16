import { cellToLatLng, gridDisk, latLngToCell, polygonToCells } from 'h3-js';
import type { Polygon } from 'geojson';
import { expandH3CellId } from '../h3-cell-id.js';
import type { ViewportBounds } from '../types/viewport.js';

export type H3CellsForViewportOptions = {
  resolution: number;
  centerLat?: number;
  centerLng?: number;
  fallbackDiskK?: number;
  maxEvalCells?: number;
};

export type ViewportH3PrioritizeOptions = {
  bounds: ViewportBounds;
  centerLat: number;
  centerLng: number;
  limit: number;
};

function viewportPolygon(bounds: ViewportBounds): Polygon {
  const { west, south, east, north } = bounds;
  return {
    type: 'Polygon',
    coordinates: [
      [
        [west, south],
        [east, south],
        [east, north],
        [west, north],
        [west, south],
      ],
    ],
  };
}

function polygonToH3(polygon: Polygon, resolution: number): string[] {
  try {
    return polygonToCells(polygon.coordinates, resolution, true);
  } catch {
    return [];
  }
}

function h3ToCoordinates(cellId: string): [number, number] {
  return cellToLatLng(expandH3CellId(cellId)) as [number, number];
}

export function h3CellsForViewportBounds(
  bounds: ViewportBounds,
  options: H3CellsForViewportOptions
): string[] {
  const { resolution, centerLat, centerLng, fallbackDiskK = 1, maxEvalCells } = options;

  try {
    const tessellated = polygonToH3(viewportPolygon(bounds), resolution);
    if (maxEvalCells !== undefined && tessellated.length > maxEvalCells) return [];
    if (tessellated.length > 0) return tessellated;
  } catch {
    /* fall through */
  }

  const lat = centerLat ?? (bounds.south + bounds.north) / 2;
  const lng = centerLng ?? (bounds.west + bounds.east) / 2;

  try {
    const center = latLngToCell(lat, lng, resolution);
    return gridDisk(center, fallbackDiskK);
  } catch {
    return [];
  }
}

function cellDistanceSq(cell: string, lat: number, lng: number): number {
  const [clat, clng] = h3ToCoordinates(cell);
  const dlat = clat - lat;
  const dlng = clng - lng;
  return dlat * dlat + dlng * dlng;
}

export function prioritizeH3CellsNearCenter(
  cells: string[],
  lat: number,
  lng: number,
  limit: number
): string[] {
  if (cells.length <= limit) return cells;
  return [...cells]
    .sort((a, b) => cellDistanceSq(a, lat, lng) - cellDistanceSq(b, lat, lng))
    .slice(0, limit);
}

export function prioritizeH3CellsForViewport(
  cells: string[],
  options: ViewportH3PrioritizeOptions
): string[] {
  if (cells.length <= options.limit) return cells;

  const corners: [number, number][] = [
    [options.bounds.north, options.bounds.west],
    [options.bounds.north, options.bounds.east],
    [options.bounds.south, options.bounds.east],
    [options.bounds.south, options.bounds.west],
  ];

  const picked = new Set<string>();

  for (const [lat, lng] of corners) {
    if (picked.size >= options.limit) break;
    let best: string | null = null;
    let bestDist = Infinity;
    for (const cell of cells) {
      if (picked.has(cell)) continue;
      const dist = cellDistanceSq(cell, lat, lng);
      if (dist < bestDist) {
        bestDist = dist;
        best = cell;
      }
    }
    if (best) picked.add(best);
  }

  const remaining = cells
    .filter((cell) => !picked.has(cell))
    .sort(
      (a, b) =>
        cellDistanceSq(a, options.centerLat, options.centerLng) -
        cellDistanceSq(b, options.centerLat, options.centerLng)
    );

  for (const cell of remaining) {
    if (picked.size >= options.limit) break;
    picked.add(cell);
  }

  return [...picked];
}
