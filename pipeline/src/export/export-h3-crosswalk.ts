/**
 * Export H3 → ZIP crosswalk to Globe CDN under /cell/r{N}/{compactCellId}.json.
 * Rolls native r5 ZIP index to each tier in PLATFORM_H3_CROSSWALK_TIERS.
 */

import * as fs from 'fs';
import * as path from 'path';
import { compactH3CellId, globeCellShardUrl } from '../../../host/paths-node.js';
import { writeJson } from '../fs/io.js';
import { rollupH3ToZips } from '../georef/crosswalks.js';
import {
  H3_ZIP_INDEX_RESOLUTION,
  PLATFORM_H3_CROSSWALK_TIERS,
  PLATFORM_H3_RESOLUTION,
} from '../h3-resolution.js';
import { GEOREF_BUILD } from '../repo-paths.js';

export type H3CrosswalkShardV1 = {
  version: 1;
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
};

export type ExportH3CrosswalkResult = {
  /** Cells in the default (platform) tier. */
  cellCount: number;
  shardCount: number;
  tierCounts: Record<number, number>;
  /** @deprecated Use shardCount */
  regionCount: number;
  skipped: boolean;
};

function exportTier(
  destRoot: string,
  resolution: number,
  h3ToZips: Record<string, string[]>
): { cellCount: number; catalog: H3CrosswalkTierCatalogV1 } {
  const tierDir = path.join(destRoot, 'cell', `r${resolution}`);
  fs.mkdirSync(tierDir, { recursive: true });

  const entries: Array<{ id: string; url: string; zipCount: number }> = [];
  let cellCount = 0;

  for (const [cellId, zips] of Object.entries(h3ToZips)) {
    const compactId = compactH3CellId(cellId);
    if (!compactId || zips.length === 0) continue;

    const shard: H3CrosswalkShardV1 = {
      version: 1,
      resolution,
      cellId: compactId,
      zips: [...zips].sort(),
    };
    const shardPath = path.join(tierDir, `${compactId}.json`);
    writeJson(shardPath, shard);
    const legacyPath = path.join(tierDir, compactId);
    if (fs.existsSync(legacyPath)) fs.unlinkSync(legacyPath);
    entries.push({
      id: compactId,
      url: globeCellShardUrl(resolution, compactId),
      zipCount: zips.length,
    });
    cellCount += 1;
  }

  entries.sort((a, b) => a.id.localeCompare(b.id));
  writeJson(path.join(tierDir, 'index.json'), {
    version: 1,
    resolution,
    cellCount,
    cells: entries,
  });

  return {
    cellCount,
    catalog: {
      resolution,
      cellCount,
      urlPattern: `/cell/r${resolution}/{cellId}`,
      index: `/cell/r${resolution}/index.json`,
    },
  };
}

export function exportH3Crosswalk(options: {
  destRoot: string;
  georefBuild?: string;
}): ExportH3CrosswalkResult {
  const georefBuild = options.georefBuild ?? GEOREF_BUILD;
  const srcPath = path.join(georefBuild, 'crosswalks/h3-r5-to-zips.json');
  if (!fs.existsSync(srcPath)) {
    return { cellCount: 0, shardCount: 0, tierCounts: {}, regionCount: 0, skipped: true };
  }

  const h3R5ToZips = JSON.parse(fs.readFileSync(srcPath, 'utf8')) as Record<
    string,
    string[]
  >;

  const tierCounts: Record<number, number> = {};
  const tiers: H3CrosswalkTierCatalogV1[] = [];
  let shardCount = 0;

  for (const resolution of PLATFORM_H3_CROSSWALK_TIERS) {
    const rolled =
      resolution === H3_ZIP_INDEX_RESOLUTION
        ? h3R5ToZips
        : rollupH3ToZips(h3R5ToZips, resolution);
    const tier = exportTier(options.destRoot, resolution, rolled);
    tierCounts[resolution] = tier.cellCount;
    shardCount += tier.cellCount;
    tiers.push(tier.catalog);
  }

  const catalog: H3CrosswalkCatalogV2 = {
    version: 2,
    nativeResolution: H3_ZIP_INDEX_RESOLUTION,
    defaultResolution: PLATFORM_H3_RESOLUTION,
    tiers,
  };
  fs.mkdirSync(path.join(options.destRoot, 'cell'), { recursive: true });
  writeJson(path.join(options.destRoot, 'cell', 'index.json'), catalog);

  const defaultCells = tierCounts[PLATFORM_H3_RESOLUTION] ?? 0;

  return {
    cellCount: defaultCells,
    shardCount,
    tierCounts,
    regionCount: shardCount,
    skipped: false,
  };
}
