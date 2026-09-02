/**
 * Copy geo-index H3 crosswalk artifacts into Globe CDN dist layout (/h3/crosswalks).
 */

import * as fs from 'fs';
import * as path from 'path';
import { GEO_INDEX_BUILD } from '../../src/repo-paths.js';
import { copyFileIfStale, ensureDir } from '../../src/fs/io.js';

const H3_CROSSWALK_STEMS = ['h3-r5-to-zips', 'h3-r3-to-zips', 'h3-r4-to-zips', 'meta'] as const;

export type CopyGeoIndexToDistOptions = {
  destRoot: string;
  geoIndexBuild?: string;
};

export type CopyGeoIndexToDistResult = {
  crosswalkPaths: string[];
  skipped: string[];
};

export function copyGeoIndexToDist(
  options: CopyGeoIndexToDistOptions
): CopyGeoIndexToDistResult {
  const geoIndexBuild = options.geoIndexBuild ?? GEO_INDEX_BUILD;
  const crosswalksDir = path.join(geoIndexBuild, 'crosswalks');
  const destDir = path.join(options.destRoot, 'h3', 'crosswalks');
  ensureDir(destDir);

  const skipped: string[] = [];
  const crosswalkPaths: string[] = [];

  for (const stem of H3_CROSSWALK_STEMS) {
    const src = path.join(crosswalksDir, `${stem}.json`);
    const dest = path.join(destDir, `${stem}.json`);
    if (!fs.existsSync(src)) {
      skipped.push(`${stem}.json`);
      continue;
    }
    if (copyFileIfStale(src, dest)) {
      crosswalkPaths.push(dest);
    }
  }

  return { crosswalkPaths, skipped };
}
