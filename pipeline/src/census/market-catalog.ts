/**
 * DMA → ZIP / H3 cell catalog (from Nielsen shapes + zip-h3 index).
 */

import * as fs from 'fs';
import * as path from 'node:path';
import { zipToH3ParentCell } from '../georef/crosswalks.js';
import { readJsonFile } from '../ingest/io.js';
import { compactH3CellId } from '../lockers/h3-cell-id.js';
import { NIELSEN_DIR, ZIP_H3_INDEX } from '../repo-paths.js';
import { canonicalDmaSlug } from '../georef/county-dma-index.js';
import { zipsForDmaGeometry } from './dma-zips.js';
import {
  assertEveryDmaHasMarketCell,
  createCellZipCounts,
  pruneMarketCellOutliers,
  recordCellZipCount,
} from './market-cells-refine.js';

type GeoPolygon = { type: 'Polygon'; coordinates: number[][][] };
type GeoMultiPolygon = { type: 'MultiPolygon'; coordinates: number[][][][] };
type H3ZipIndex = Record<string, string[]>;

export function buildDmaCatalog(
  zipRows: Record<string, unknown>,
  zipToH3R5: Record<string, string>,
  resolution: number
): { markets: Record<string, number>; marketCells: Record<string, string[]> } {
  const index = readJsonFile<H3ZipIndex>(ZIP_H3_INDEX);
  const markets: Record<string, number> = {};
  const marketCells: Record<string, string[]> = {};
  const cellZipCounts = createCellZipCounts();
  const dmaSlugs: string[] = [];

  for (const file of fs
    .readdirSync(NIELSEN_DIR)
    .filter((f) => f.endsWith('.json') && f !== 'index.json')
    .sort()) {
    const slug = canonicalDmaSlug(file.replace(/\.json$/, ''));
    dmaSlugs.push(slug);
    const dma = readJsonFile<{ geometry: GeoPolygon | GeoMultiPolygon }>(
      path.join(NIELSEN_DIR, file)
    );
    const dmaZips = zipsForDmaGeometry(dma.geometry, index);
    const cells = new Set<string>();
    let count = 0;
    for (const zip of dmaZips) {
      if (!zipRows[zip]) continue;
      count++;
      const fullCell = zipToH3ParentCell(zip, undefined, zipToH3R5, resolution);
      if (!fullCell) continue;
      const cellId = compactH3CellId(fullCell);
      if (!cellId) continue;
      cells.add(cellId);
      recordCellZipCount(cellZipCounts, cellId, slug);
    }
    markets[slug] = count;
    marketCells[slug] = [...cells].sort();
  }

  const refined = pruneMarketCellOutliers(marketCells, cellZipCounts);
  const slugsWithCells = dmaSlugs.filter((slug) => (marketCells[slug]?.length ?? 0) > 0);
  assertEveryDmaHasMarketCell(refined, slugsWithCells);

  return { markets, marketCells: refined };
}
