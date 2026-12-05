/**
 * DMA → ZIP / H3 cell catalog (Nielsen slug list + @local-hosting/waystone/crosswalk dmaToZips).
 */

import * as fs from 'fs';
import { compactH3CellId } from '@local-hosting/waystone/h3';
import { zipsInDma } from '@local-hosting/waystone/crosswalk';
import { zipToH3ParentCell } from '../crosswalk/crosswalks.js';
import { NIELSEN_DIR } from '../repo-paths.js';
import { canonicalDmaSlug } from '../crosswalk/county-dma-index.js';
import { toZip5 } from './dma-zips.js';
import {
  assertEveryDmaHasMarketCell,
  createCellZipCounts,
  pruneMarketCellOutliers,
  recordCellZipCount,
} from './market-cells-refine.js';

export function buildDmaCatalog(
  zipRows: Record<string, unknown>,
  zipToH3R5: Record<string, string>,
  resolution: number
): { markets: Record<string, number>; marketCells: Record<string, string[]> } {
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
    const dmaZips = new Set<string>();
    for (const zip of zipsInDma(slug)) {
      const zip5 = toZip5(zip);
      if (zip5) dmaZips.add(zip5);
    }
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
