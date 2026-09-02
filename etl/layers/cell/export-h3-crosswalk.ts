/**
 * Export H3 → ZIP crosswalk to Globe CDN under /h3/r{N}/{compactCellId}.json.
 * Rolls native r5 ZIP index to each tier in PLATFORM_H3_CROSSWALK_TIERS.
 */

import * as fs from 'fs';
import * as path from 'path';
import { compactH3CellId, globeH3ShardUrl } from '../../../app/paths-node.js';
import { isDestOlderThan, maxSourceMtimeMs, readJson, writeJson, writeJsonIfStale } from '../../src/fs/io.js';
import { resolveH3ToZipsAtResolution } from '../../src/crosswalk/crosswalks.js';
import {
  H3_ZIP_INDEX_RESOLUTION,
  PLATFORM_H3_CROSSWALK_EXPORT_TIERS,
  PLATFORM_H3_RESOLUTION,
  PLATFORM_H3_CROSSWALK_TIERS,
} from '../../src/h3-resolution.js';
import { CROSSWALK_BUILD } from '../../src/repo-paths.js';
import { createProgressBar, progressEnabled } from '../../src/cli/progress.js';
import { pruneStaleH3CrosswalkTiersFromCatalog, pruneStaleH3CellBundlesFromCatalog, pruneStaleH3LayersDir } from '../../core/crosswalk/prune-crosswalk-dist.js';

export type H3CrosswalkShardV1 = {
  version: 1 | 2;
  resolution: number;
  cellId: string;
  zips: string[];
};

export type H3CrosswalkTierCatalogV1 = {
  resolution: number;
  cellCount: number;
  urlPattern: string;
  index: string;
};

export type H3CrosswalkCatalogV2 = {
  version: 2;
  nativeResolution: number;
  defaultResolution: number;
  tiers: H3CrosswalkTierCatalogV1[];
  geometry?: {
    version: number;
    countyMinZoom: number;
    keys: string[];
    resolutions: number[];
    bundleCount: number;
  };
};

export type ExportH3CrosswalkResult = {
  /** Cells in the default (platform) tier. */
  cellCount: number;
  shardCount: number;
  tierCounts: Record<number, number>;
  /** @deprecated Use shardCount */
  regionCount: number;
  skipped: boolean;
  preserved?: boolean;
};

function finalizeH3PublishCleanup(destRoot: string): void {
  pruneStaleH3CrosswalkTiersFromCatalog(destRoot);
  pruneStaleH3CellBundlesFromCatalog(destRoot);
  pruneStaleH3LayersDir(destRoot);
}

function readPreservedH3Export(destRoot: string): ExportH3CrosswalkResult {
  const catalog = readJson<H3CrosswalkCatalogV2>(path.join(destRoot, 'h3', 'index.json'));
  const tierCounts: Record<number, number> = {};
  for (const tier of catalog.tiers) {
    tierCounts[tier.resolution] = tier.cellCount;
  }
  const shardCount = Object.values(tierCounts).reduce((sum, count) => sum + count, 0);
  return {
    cellCount: tierCounts[PLATFORM_H3_RESOLUTION] ?? 0,
    shardCount,
    tierCounts,
    regionCount: shardCount,
    skipped: false,
    preserved: true,
  };
}


function isH3CrosswalkExportComplete(
  destRoot: string,
  exportTiers: readonly number[]
): boolean {
  for (const resolution of exportTiers) {
    const tierIndexPath = path.join(destRoot, 'h3', `r${resolution}`, 'index.json');
    if (!fs.existsSync(tierIndexPath)) return false;
  }
  return true;
}

function readExistingTierCatalogs(
  destRoot: string,
  exportTiers: readonly number[]
): { tiers: H3CrosswalkTierCatalogV1[]; tierCounts: Record<number, number> } {
  const tiers: H3CrosswalkTierCatalogV1[] = [];
  const tierCounts: Record<number, number> = {};
  for (const resolution of exportTiers) {
    const tierIndexPath = path.join(destRoot, 'h3', `r${resolution}`, 'index.json');
    if (!fs.existsSync(tierIndexPath)) continue;
    const tierIndex = readJson<{ resolution: number; cellCount: number }>(tierIndexPath);
    tiers.push({
      resolution,
      cellCount: tierIndex.cellCount,
      urlPattern: `/h3/r{resolution}/{cellId}`,
      index: `/h3/r${resolution}/index.json`,
    });
    tierCounts[resolution] = tierIndex.cellCount;
  }
  tiers.sort((a, b) => a.resolution - b.resolution);
  return { tiers, tierCounts };
}

function tiersNeedingExport(
  destRoot: string,
  exportTiers: readonly number[],
  sourceMtimeMs: number
): number[] {
  return exportTiers.filter((resolution) => {
    const tierIndexPath = path.join(destRoot, 'h3', `r${resolution}`, 'index.json');
    if (!fs.existsSync(tierIndexPath)) return true;
    return isDestOlderThan(tierIndexPath, sourceMtimeMs);
  });
}

function exportTier(
  destRoot: string,
  resolution: number,
  h3ToZips: Record<string, string[]>,
  sourceMtimeMs: number
): { cellCount: number; catalog: H3CrosswalkTierCatalogV1; shardsWritten: number } {
  const tierDir = path.join(destRoot, 'h3', `r${resolution}`);
  fs.mkdirSync(tierDir, { recursive: true });

  const entries: Array<{ id: string; url: string; zipCount: number }> = [];
  let cellCount = 0;
  let shardsWritten = 0;
  const shardPairs = Object.entries(h3ToZips).filter(([cellId, zips]) => {
    const compactId = compactH3CellId(cellId);
    return compactId && zips.length > 0;
  });
  const bar =
    shardPairs.length > 0 && progressEnabled()
      ? createProgressBar({
          label: `h3 r${resolution}`,
          total: shardPairs.length,
          mode: 'count',
        })
      : null;

  for (const [cellId, zips] of shardPairs) {
    const compactId = compactH3CellId(cellId)!;
    const shardPath = path.join(tierDir, `${compactId}.json`);
    const existing = fs.existsSync(shardPath)
      ? readJson<{
          county?: Record<string, unknown>;
          dma?: Record<string, unknown>;
        }>(shardPath)
      : null;

    const shard: H3CrosswalkShardV1 & {
      county?: Record<string, unknown>;
      dma?: Record<string, unknown>;
    } = {
      version: 2,
      resolution,
      cellId: compactId,
      zips: [...zips].sort(),
      ...(existing?.county ? { county: existing.county } : {}),
      ...(existing?.dma ? { dma: existing.dma } : {}),
    };
    if (writeJsonIfStale(shardPath, shard, sourceMtimeMs)) {
      shardsWritten += 1;
    }
    const legacyPath = path.join(tierDir, compactId);
    if (fs.existsSync(legacyPath)) fs.unlinkSync(legacyPath);
    entries.push({
      id: compactId,
      url: globeH3ShardUrl(resolution, compactId),
      zipCount: zips.length,
    });
    cellCount += 1;
    if (bar) bar.set(cellCount);
  }

  if (bar) bar.done(`${cellCount.toLocaleString()} cells`);

  entries.sort((a, b) => a.id.localeCompare(b.id));
  writeJson(path.join(tierDir, 'index.json'), {
    version: 1,
    resolution,
    cellCount,
    cells: entries,
  });

  return {
    cellCount,
    shardsWritten,
    catalog: {
      resolution,
      cellCount,
      urlPattern: `/h3/r{resolution}/{cellId}`,
      index: `/h3/r${resolution}/index.json`,
    },
  };
}

export function exportH3Crosswalk(options: {
  destRoot: string;
  crosswalkBuild?: string;
  tiers?: readonly number[];
}): ExportH3CrosswalkResult {
  const crosswalkBuild = options.crosswalkBuild ?? CROSSWALK_BUILD;
  const srcPath = path.join(crosswalkBuild, 'crosswalks/h3-r5-to-zips.json');
  if (!fs.existsSync(srcPath)) {
    return { cellCount: 0, shardCount: 0, tierCounts: {}, regionCount: 0, skipped: true };
  }

  const sourceMtimeMs = maxSourceMtimeMs(srcPath);
  const catalogPath = path.join(options.destRoot, 'h3', 'index.json');
  const exportTiers = options.tiers ?? PLATFORM_H3_CROSSWALK_EXPORT_TIERS;
  const complete = isH3CrosswalkExportComplete(options.destRoot, exportTiers);
  if (!isDestOlderThan(catalogPath, sourceMtimeMs) && complete) {
    finalizeH3PublishCleanup(options.destRoot);
    return readPreservedH3Export(options.destRoot);
  }

  const tiersToRun = tiersNeedingExport(options.destRoot, exportTiers, sourceMtimeMs);
  if (tiersToRun.length === 0 && complete) {
    finalizeH3PublishCleanup(options.destRoot);
    return readPreservedH3Export(options.destRoot);
  }

  const h3R5ToZips = JSON.parse(fs.readFileSync(srcPath, 'utf8')) as Record<
    string,
    string[]
  >;

  const existing = readExistingTierCatalogs(options.destRoot, exportTiers);
  const tierCounts: Record<number, number> = { ...existing.tierCounts };
  let tiers = existing.tiers.filter((tier) => !tiersToRun.includes(tier.resolution));
  let shardCount = Object.values(tierCounts).reduce((sum, count) => sum + count, 0);

  for (const resolution of tiersToRun) {
    const rolled = resolveH3ToZipsAtResolution(
      h3R5ToZips,
      resolution,
      H3_ZIP_INDEX_RESOLUTION
    );
    const tier = exportTier(options.destRoot, resolution, rolled, sourceMtimeMs);
    tierCounts[resolution] = tier.cellCount;
    tiers = [...tiers.filter((entry) => entry.resolution !== resolution), tier.catalog].sort(
      (a, b) => a.resolution - b.resolution
    );
    shardCount = Object.values(tierCounts).reduce((sum, count) => sum + count, 0);

    const existingCatalog = fs.existsSync(catalogPath)
      ? readJson<H3CrosswalkCatalogV2>(catalogPath)
      : null;
    const partialCatalog: H3CrosswalkCatalogV2 = {
      version: 2,
      nativeResolution: H3_ZIP_INDEX_RESOLUTION,
      defaultResolution: PLATFORM_H3_RESOLUTION,
      tiers: [...tiers],
      ...(existingCatalog?.geometry ? { geometry: existingCatalog.geometry } : {}),
    };
    fs.mkdirSync(path.join(options.destRoot, 'h3'), { recursive: true });
    writeJson(catalogPath, partialCatalog);
  }

  const defaultCells = tierCounts[PLATFORM_H3_RESOLUTION] ?? 0;

  finalizeH3PublishCleanup(options.destRoot);

  return {
    cellCount: defaultCells,
    shardCount,
    tierCounts,
    regionCount: shardCount,
    skipped: false,
  };
}
