/**
 * Prune geographically disconnected H3 outliers from per-DMA marketCells.
 * Keeps each DMA's largest grid-connected cluster so every market still appears on the map.
 */

import { gridDisk } from 'h3-js';
import { compactH3CellId, expandH3CellId } from '@doppler-group/geokit/h3';

/** ZIP count per DMA slug within one H3 cell. */
export type CellZipCounts = Map<string, Map<string, number>>;

export function createCellZipCounts(): CellZipCounts {
  return new Map();
}

export function recordCellZipCount(
  cellZipCounts: CellZipCounts,
  cellId: string,
  dmaSlug: string
): void {
  const compact = compactH3CellId(cellId);
  if (!compact) return;
  const byDma = cellZipCounts.get(compact) ?? new Map<string, number>();
  byDma.set(dmaSlug, (byDma.get(dmaSlug) ?? 0) + 1);
  cellZipCounts.set(compact, byDma);
}

function h3NeighborCells(cellId: string): string[] {
  const full = expandH3CellId(cellId);
  const self = compactH3CellId(full);
  return gridDisk(full, 1)
    .map((neighbor) => compactH3CellId(neighbor))
    .filter((neighbor): neighbor is string => Boolean(neighbor && neighbor !== self));
}

export function largestConnectedComponent(cellIds: readonly string[]): Set<string> {
  const available = new Set(
    cellIds.map((cell) => compactH3CellId(cell)).filter((cell): cell is string => Boolean(cell))
  );
  if (available.size <= 1) return available;

  const visited = new Set<string>();
  let largest = new Set<string>();

  for (const start of available) {
    if (visited.has(start)) continue;

    const component = new Set<string>();
    const queue = [start];
    while (queue.length > 0) {
      const cell = queue.pop();
      if (!cell || visited.has(cell) || !available.has(cell)) continue;
      visited.add(cell);
      component.add(cell);
      for (const neighbor of h3NeighborCells(cell)) {
        if (available.has(neighbor) && !visited.has(neighbor)) queue.push(neighbor);
      }
    }

    if (component.size > largest.size) largest = component;
  }

  return largest;
}

function pickAnchorCell(
  dmaSlug: string,
  cells: readonly string[],
  cellZipCounts: CellZipCounts
): string {
  let best = compactH3CellId(cells[0] ?? '') ?? '';
  let bestCount = -1;
  for (const raw of cells) {
    const cell = compactH3CellId(raw);
    if (!cell) continue;
    const count = cellZipCounts.get(cell)?.get(dmaSlug) ?? 0;
    if (count > bestCount || (count === bestCount && cell.localeCompare(best) < 0)) {
      best = cell;
      bestCount = count;
    }
  }
  return best;
}

export function pruneMarketCellOutliers(
  marketCells: Record<string, string[]>,
  cellZipCounts: CellZipCounts
): Record<string, string[]> {
  const refined: Record<string, string[]> = {};

  for (const [slug, rawCells] of Object.entries(marketCells)) {
    const cells = rawCells
      .map((cell) => compactH3CellId(cell))
      .filter((cell): cell is string => Boolean(cell));
    if (cells.length <= 1) {
      refined[slug] = [...cells].sort();
      continue;
    }

    const keep = largestConnectedComponent(cells);
    refined[slug] =
      keep.size > 0 ? [...keep].sort() : [pickAnchorCell(slug, cells, cellZipCounts)];
  }

  for (const slug of Object.keys(marketCells)) {
    if (refined[slug]?.length) continue;
    const fallback = marketCells[slug] ?? [];
    if (!fallback.length) {
      refined[slug] = [];
      continue;
    }
    refined[slug] = [pickAnchorCell(slug, fallback, cellZipCounts)];
  }

  return refined;
}


export function buildCellToDmaMap(marketCells: Record<string, string[]>): Map<string, string> {
  const map = new Map<string, string>();
  for (const [slug, cells] of Object.entries(marketCells)) {
    for (const cell of cells) {
      const compact = compactH3CellId(cell) ?? cell;
      map.set(compact, slug);
    }
  }
  return map;
}

export function assertEveryDmaHasMarketCell(
  marketCells: Record<string, string[]>,
  dmaSlugs: readonly string[]
): void {
  const missing = dmaSlugs.filter((slug) => !(marketCells[slug]?.length));
  if (missing.length > 0) {
    throw new Error(`marketCells refine: DMAs with no H3 cell: ${missing.join(', ')}`);
  }
}
