/**
 * Copy us-crosswalk crosswalk build artifacts into Globe CDN dist layout.
 *
 * Published US crosswalk stems go to `/us/indexes/crosswalks/{stem}.json`.
 * H3 rollups are read from `h3-index` (`zip-h3-index.json` on the US indexes tree).
 * Internal tables (zip-to-h3-r5, dma-to-counties) stay in compile for waystone codegen.
 */

import * as fs from 'fs';
import * as path from 'path';
import { US_CROSSWALK_BUILD, H3_INDEX_BUILD } from '../../src/repo-paths.js';
import { copyFileIfStale, ensureDir, readJson, writeJson } from '../../src/fs/io.js';
import { globeCountryRelPath } from '../../../app/paths-node.js';

/** Published to `/us/indexes/crosswalks/{stem}.json`. */
export const US_CROSSWALK_CDN_STEMS = [
  'dma-region',
  'county-to-dma',
] as const;

export type CopyUsCrosswalkToDistOptions = {
  destRoot: string;
  usCrosswalkBuild?: string;
  h3IndexBuild?: string;
};

export type CopyUsCrosswalkToDistResult = {
  zipH3IndexPath: string;
  crosswalkPaths: string[];
  skipped: string[];
};

function copyJsonFile(src: string, dest: string): boolean {
  return copyFileIfStale(src, dest);
}

function resolveH3R5ToZipsPath(h3IndexBuild: string): string {
  return path.join(h3IndexBuild, 'crosswalks', 'h3-r5-to-zips.json');
}

export function copyUsCrosswalkToDist(
  options: CopyUsCrosswalkToDistOptions
): CopyUsCrosswalkToDistResult {
  const usCrosswalkBuild = options.usCrosswalkBuild ?? US_CROSSWALK_BUILD;
  const h3IndexBuild = options.h3IndexBuild ?? H3_INDEX_BUILD;
  const crosswalksDir = path.join(usCrosswalkBuild, 'crosswalks');
  const indexesDir = path.join(options.destRoot, globeCountryRelPath('us', 'indexes'));
  const crosswalkDestDir = path.join(indexesDir, 'crosswalks');
  ensureDir(crosswalkDestDir);

  const skipped: string[] = [];
  const crosswalkPaths: string[] = [];

  const zipH3Dest = path.join(indexesDir, 'zip-h3-index.json');
  const h3Source = resolveH3R5ToZipsPath(h3IndexBuild);
  if (fs.existsSync(h3Source)) {
    writeJson(zipH3Dest, readJson(h3Source));
  } else {
    skipped.push('zip-h3-index.json');
  }

  for (const stem of US_CROSSWALK_CDN_STEMS) {
    const src = path.join(crosswalksDir, `${stem}.json`);
    const dest = path.join(crosswalkDestDir, `${stem}.json`);
    if (!fs.existsSync(src)) {
      skipped.push(`${stem}.json`);
      continue;
    }
    copyJsonFile(src, dest);
    crosswalkPaths.push(dest);
  }

  return {
    zipH3IndexPath: zipH3Dest,
    crosswalkPaths,
    skipped,
  };
}

export function assertZipH3IndexCopied(zipH3IndexPath: string): void {
  if (!fs.existsSync(zipH3IndexPath)) {
    throw new Error(`missing zip-h3 index at ${zipH3IndexPath}`);
  }
  const data = readJson<Record<string, unknown>>(zipH3IndexPath);
  if (!data || typeof data !== 'object' || Object.keys(data).length === 0) {
    throw new Error(`zip-h3 index is empty at ${zipH3IndexPath}`);
  }
}

export function writeZipH3IndexFromBuild(
  destRoot: string,
  options: { usCrosswalkBuild?: string; h3IndexBuild?: string } = {}
): string {
  const h3IndexBuild = options.h3IndexBuild ?? H3_INDEX_BUILD;
  const result = copyUsCrosswalkToDist({ destRoot, ...options });
  const h3Source = resolveH3R5ToZipsPath(h3IndexBuild);
  if (!fs.existsSync(h3Source)) {
    throw new Error(`h3-index crosswalk build missing h3-r5-to-zips.json (${h3Source})`);
  }
  writeJson(result.zipH3IndexPath, readJson(h3Source));
  return result.zipH3IndexPath;
}
