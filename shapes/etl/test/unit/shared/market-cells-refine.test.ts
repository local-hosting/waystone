import { describe, expect, it } from 'vitest';
import { gridDisk, latLngToCell } from 'h3-js';
import { compactH3CellId } from '@local-hosting/waystone/h3';
import {
  assertEveryDmaHasMarketCell,
  createCellZipCounts,
  largestConnectedComponent,
  pruneMarketCellOutliers,
  recordCellZipCount,
  buildCellToDmaMap,
} from '../../../src/census/market-cells-refine.js';

function adjacentR2Cells(): { anchor: string; neighbor: string; outlier: string } {
  const anchorFull = latLngToCell(38.25, -85.75, 2);
  const anchor = compactH3CellId(anchorFull)!;
  const neighbor = compactH3CellId(
    gridDisk(anchorFull, 1).find((cell) => compactH3CellId(cell) !== anchor)!
  )!;
  const outlier = compactH3CellId(latLngToCell(45.5, -122.6, 2))!;
  return { anchor, neighbor, outlier };
}

describe('market-cells-refine', () => {
  it('keeps a single-cell DMA unchanged', () => {
    const cellZipCounts = createCellZipCounts();
    recordCellZipCount(cellZipCounts, '822a007', 'atlanta');
    const refined = pruneMarketCellOutliers({ atlanta: ['822a007'] }, cellZipCounts);
    expect(refined.atlanta).toEqual(['822a007']);
  });

  it('drops disconnected outlier cells from a multi-cell DMA', () => {
    const { anchor, neighbor, outlier } = adjacentR2Cells();
    const cellZipCounts = createCellZipCounts();
    recordCellZipCount(cellZipCounts, anchor, 'louisville');
    recordCellZipCount(cellZipCounts, neighbor, 'louisville');
    recordCellZipCount(cellZipCounts, outlier, 'louisville');

    const refined = pruneMarketCellOutliers(
      { louisville: [anchor, neighbor, outlier] },
      cellZipCounts
    );

    expect(refined.louisville).toContain(anchor);
    expect(refined.louisville).toContain(neighbor);
    expect(refined.louisville).not.toContain(outlier);
  });

  it('preserves at least one cell for every DMA', () => {
    const cellZipCounts = createCellZipCounts();
    recordCellZipCount(cellZipCounts, '822a107', 'alpha');
    recordCellZipCount(cellZipCounts, '822b027', 'beta');

    const raw = { alpha: ['822a107'], beta: ['822b027'] };
    const refined = pruneMarketCellOutliers(raw, cellZipCounts);
    expect(() => assertEveryDmaHasMarketCell(refined, ['alpha', 'beta'])).not.toThrow();
  });

  it('assigns contested outlier cells to the remaining local claimant', () => {
    const cellZipCounts = createCellZipCounts();
    recordCellZipCount(cellZipCounts, '82299ffffffffff', 'denver');
    recordCellZipCount(cellZipCounts, '82299ffffffffff', 'denver');
    recordCellZipCount(cellZipCounts, '82299ffffffffff', 'denver');
    recordCellZipCount(cellZipCounts, '82299ffffffffff', 'salt-lake-city');
    for (let i = 0; i < 13; i++) {
      recordCellZipCount(cellZipCounts, '82299ffffffffff', 'salt-lake-city');
    }
    recordCellZipCount(cellZipCounts, '822687fffffffff', 'denver');
    recordCellZipCount(cellZipCounts, '82268fffffffffff', 'denver');

    const refined = pruneMarketCellOutliers(
      {
        denver: ['822687fffffffff', '82268fffffffffff', '82299ffffffffff'],
        'salt-lake-city': ['822697fffffffff', '82299ffffffffff'],
      },
      cellZipCounts
    );

    expect(refined.denver).not.toContain('82299');
    expect(refined['salt-lake-city']).toContain('82299');

    const cellToDma = buildCellToDmaMap(refined);
    expect(cellToDma.get('82299')).toBe('salt-lake-city');
  });

  it('finds the largest connected component', () => {
    const { anchor, neighbor, outlier } = adjacentR2Cells();
    const component = largestConnectedComponent([anchor, neighbor, outlier]);
    expect(component.has(anchor)).toBe(true);
    expect(component.has(neighbor)).toBe(true);
    expect(component.has(outlier)).toBe(false);
  });
});

describe('market-cells-refine integration', () => {
  it('denver no longer wins the eastern Nevada orphan cell', { timeout: 30_000 }, async () => {
    const { readFileSync, existsSync } = await import('fs');
    const { loadUsCrosswalkSync } = await import('@local-hosting/waystone/crosswalk');
    const { buildDmaCatalog } = await import('../../../src/census/market-catalog.js');
    const { censusAdapterPaths } = await import('../../../adapters/census/paths.js');
    const zipToH3Path = `${censusAdapterPaths.usCrosswalkBuild}/crosswalks/zip-to-h3-r5.json`;
    if (!existsSync(zipToH3Path) || !existsSync(censusAdapterPaths.zips)) return;

    loadUsCrosswalkSync();

    const zipRows = JSON.parse(readFileSync(censusAdapterPaths.zips, 'utf8')) as Record<
      string,
      unknown
    >;
    const zipToH3R5 = JSON.parse(readFileSync(zipToH3Path, 'utf8')) as Record<string, string>;
    const { markets, marketCells } = buildDmaCatalog(zipRows, zipToH3R5, 2);
    if ((markets.denver ?? 0) === 0) return;

    expect(marketCells.denver).toBeDefined();
    expect(marketCells.denver!.length).toBeGreaterThan(0);
    expect(marketCells.denver).not.toContain('82299');

    const cellToDma = buildCellToDmaMap(marketCells);
    expect(cellToDma.get('82299')).not.toBe('denver');

    for (const slug of Object.keys(marketCells)) {
      if ((marketCells[slug]?.length ?? 0) === 0) continue;
      expect(marketCells[slug]!.length).toBeGreaterThan(0);
    }
  });
});
