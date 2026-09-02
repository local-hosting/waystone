/**
 * Export geohash → ZIP crosswalk to Globe CDN under /gh/p{N}/{hash}.json.
 * Builds native p8 index from H3 r5 cell footprints, rolls up to each browse tier.
 */

import * as fs from 'fs';
import { fileURLToPath } from 'node:url';
import * as path from 'path';
import { globeGeohashShardUrl } from '../../../app/paths-node.js';
import { isDestOlderThan, maxSourceMtimeMs, readJson, writeJsonIfStale } from '../../src/fs/io.js';
import { buildGeohashNativeFromH3 } from '../../src/crosswalk/geohash-native.js';
import { resolveGeohashToZipsAtPrecision } from '../../src/crosswalk/crosswalks.js';
import {
  GEOHASH_ZIP_INDEX_PRECISION,
  PLATFORM_GEOHASH_CROSSWALK_EXPORT_TIERS,
  PLATFORM_GEOHASH_CROSSWALK_TIERS,
  PLATFORM_GEOHASH_PRECISION,
} from '../../src/geohash-resolution.js';
import { CROSSWALK_BUILD } from '../../src/repo-paths.js';
import { createProgressBar, progressEnabled } from '../../src/cli/progress.js';
import { pruneStaleGeohashCrosswalkTiersFromCatalog } from '../../core/crosswalk/prune-crosswalk-dist.js';

export type GeohashCrosswalkShardV1 = {
  version: 1;
  precision: number;
  geohash: string;
  zips: string[];
};

export type GeohashCrosswalkTierCatalogV1 = {
  precision: number;
  cellCount: number;
  urlPattern: string;
  index: string;
};

export type GeohashCrosswalkCatalogV2 = {
  version: 2;
  nativePrecision: number;
  defaultPrecision: number;
  tiers: GeohashCrosswalkTierCatalogV1[];
};

export type ExportGeohashCrosswalkResult = {
  cellCount: number;
  shardCount: number;
  tierCounts: Record<number, number>;
  regionCount: number;
  skipped: boolean;
  preserved?: boolean;
};

const GEOHASH_EXPORT_SOURCE_PATHS = [
  fileURLToPath(new URL('../crosswalk/geohash-native.ts', import.meta.url)),
  fileURLToPath(new URL('./export-geohash-crosswalk.ts', import.meta.url)),
];

function readPreservedGeohashExport(destRoot: string): ExportGeohashCrosswalkResult {
  const catalog = readJson<GeohashCrosswalkCatalogV2>(path.join(destRoot, 'gh', 'index.json'));
  const tierCounts: Record<number, number> = {};
  for (const tier of catalog.tiers) {
    tierCounts[tier.precision] = tier.cellCount;
  }
  const shardCount = Object.values(tierCounts).reduce((sum, count) => sum + count, 0);
  return {
    cellCount: tierCounts[PLATFORM_GEOHASH_PRECISION] ?? 0,
    shardCount,
    tierCounts,
    regionCount: shardCount,
    skipped: false,
    preserved: true,
  };
}

function exportTier(
  destRoot: string,
  precision: number,
  geohashToZips: Record<string, string[]>,
  sourceMtimeMs: number,
): { cellCount: number; catalog: GeohashCrosswalkTierCatalogV1 } {
  const tierDir = path.join(destRoot, 'gh', `p${precision}`);
  fs.mkdirSync(tierDir, { recursive: true });

  const entries: Array<{ id: string; url: string; zipCount: number }> = [];
  let cellCount = 0;
  const shardPairs = Object.entries(geohashToZips).filter(([geohash, zips]) => {
    const id = geohash.trim().toLowerCase();
    return id && zips.length > 0;
  });
  const bar =
    shardPairs.length > 0 && progressEnabled()
      ? createProgressBar({
          label: `gh p${precision}`,
          total: shardPairs.length,
          mode: 'count',
        })
      : null;

  for (const [geohash, zips] of shardPairs) {
    const id = geohash.trim().toLowerCase();

    const shard: GeohashCrosswalkShardV1 = {
      version: 1,
      precision,
      geohash: id,
      zips: [...zips].sort(),
    };
    writeJsonIfStale(path.join(tierDir, `${id}.json`), shard, sourceMtimeMs);
    entries.push({
      id,
      url: globeGeohashShardUrl(precision, id),
      zipCount: zips.length,
    });
    cellCount += 1;
    if (bar) bar.set(cellCount);
  }

  if (bar) bar.done(`${cellCount.toLocaleString()} cells`);

  entries.sort((a, b) => a.id.localeCompare(b.id));
  writeJsonIfStale(
    path.join(tierDir, 'index.json'),
    {
      version: 1,
      precision,
      cellCount,
      cells: entries,
    },
    sourceMtimeMs
  );

  return {
    cellCount,
    catalog: {
      precision,
      cellCount,
      urlPattern: `/gh/p{precision}/{geohash}`,
      index: `/gh/p${precision}/index.json`,
    },
  };
}

export function exportGeohashCrosswalk(options: {
  destRoot: string;
  crosswalkBuild?: string;
  tiers?: readonly number[];
}): ExportGeohashCrosswalkResult {
  const crosswalkBuild = options.crosswalkBuild ?? CROSSWALK_BUILD;
  const srcPath = path.join(crosswalkBuild, 'crosswalks/h3-r5-to-zips.json');
  if (!fs.existsSync(srcPath)) {
    return { cellCount: 0, shardCount: 0, tierCounts: {}, regionCount: 0, skipped: true };
  }

  const sourceMtimeMs = maxSourceMtimeMs(srcPath, ...GEOHASH_EXPORT_SOURCE_PATHS);
  const catalogPath = path.join(options.destRoot, 'gh', 'index.json');
  if (!isDestOlderThan(catalogPath, sourceMtimeMs)) {
    pruneStaleGeohashCrosswalkTiersFromCatalog(options.destRoot);
    return readPreservedGeohashExport(options.destRoot);
  }

  const h3R5ToZips = JSON.parse(fs.readFileSync(srcPath, 'utf8')) as Record<string, string[]>;
  const nativeGeohashToZips = buildGeohashNativeFromH3(h3R5ToZips, GEOHASH_ZIP_INDEX_PRECISION);

  const tierCounts: Record<number, number> = {};
  const tiers: GeohashCrosswalkTierCatalogV1[] = [];
  let shardCount = 0;

  const exportTiers = options.tiers ?? PLATFORM_GEOHASH_CROSSWALK_EXPORT_TIERS;

  for (const precision of exportTiers) {
    const rolled = resolveGeohashToZipsAtPrecision(
      h3R5ToZips,
      nativeGeohashToZips,
      precision,
      GEOHASH_ZIP_INDEX_PRECISION
    );
    const tier = exportTier(options.destRoot, precision, rolled, sourceMtimeMs);
    tierCounts[precision] = tier.cellCount;
    shardCount += tier.cellCount;
    tiers.push(tier.catalog);
  }

  const catalog: GeohashCrosswalkCatalogV2 = {
    version: 2,
    nativePrecision: GEOHASH_ZIP_INDEX_PRECISION,
    defaultPrecision: PLATFORM_GEOHASH_PRECISION,
    tiers,
  };
  fs.mkdirSync(path.join(options.destRoot, 'gh'), { recursive: true });
  writeJsonIfStale(catalogPath, catalog, sourceMtimeMs);

  const defaultCells = tierCounts[PLATFORM_GEOHASH_PRECISION] ?? 0;

  pruneStaleGeohashCrosswalkTiersFromCatalog(options.destRoot);

  return {
    cellCount: defaultCells,
    shardCount,
    tierCounts,
    regionCount: shardCount,
    skipped: false,
  };
}
