/**
 * Copy us-geo-index crosswalk build artifacts into Globe CDN dist layout.
 *
 * Only **legacy** stems are published to the shapes CDN — internal tables
 * (zip-to-h3-r5, dma-to-counties, dma-to-zips) stay in compile for
 * `@doppler-group/geokit/crosswalk` codegen. Browsers with crosswalk npm use bundled tables;
 * older clients still fetch these JSON endpoints.
 */

import * as fs from 'fs';
import * as path from 'path';
import { CROSSWALK_BUILD, GEO_INDEX_BUILD } from '../../src/repo-paths.js';
import { copyFileIfStale, ensureDir, readJson, writeJson } from '../../src/fs/io.js';
import { globeCountryRelPath } from '../../../app/paths-node.js';

/** Published to `/us/indexes/crosswalks/{stem}.json` for legacy shapes CDN clients. */
export const LEGACY_US_CROSSWALK_STEMS = [
  'dma-region',
  'county-to-dma',
] as const;

export type CopyUsGeoIndexToDistOptions = {
  destRoot: string;
  crosswalkBuild?: string;
};

export type CopyUsGeoIndexToDistResult = {
  zipH3IndexPath: string;
  crosswalkPaths: string[];
  skipped: string[];
};

function copyJsonFile(src: string, dest: string): boolean {
  return copyFileIfStale(src, dest);
}

function resolveH3R5ToZipsSource(crosswalkBuild: string): string | null {
  const geoH3Src = path.join(GEO_INDEX_BUILD, 'crosswalks', 'h3-r5-to-zips.json');
  if (fs.existsSync(geoH3Src)) return geoH3Src;
  const legacyH3Src = path.join(crosswalkBuild, 'crosswalks', 'h3-r5-to-zips.json');
  if (fs.existsSync(legacyH3Src)) return legacyH3Src;
  return null;
}

export function copyUsGeoIndexToDist(
  options: CopyUsGeoIndexToDistOptions
): CopyUsGeoIndexToDistResult {
  const crosswalkBuild = options.crosswalkBuild ?? CROSSWALK_BUILD;
  const crosswalksDir = path.join(crosswalkBuild, 'crosswalks');
  const indexesDir = path.join(options.destRoot, globeCountryRelPath('us', 'indexes'));
  const crosswalkDestDir = path.join(indexesDir, 'crosswalks');
  ensureDir(crosswalkDestDir);

  const skipped: string[] = [];
  const crosswalkPaths: string[] = [];

  const zipH3Dest = path.join(indexesDir, 'zip-h3-index.json');
  const h3Source = resolveH3R5ToZipsSource(crosswalkBuild);
  if (h3Source) {
    writeJson(zipH3Dest, readJson(h3Source));
  } else {
    skipped.push('zip-h3-index.json');
  }

  for (const stem of LEGACY_US_CROSSWALK_STEMS) {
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
  crosswalkBuild: string,
  destRoot: string
): string {
  const result = copyUsGeoIndexToDist({ destRoot, crosswalkBuild });
  const h3Source = resolveH3R5ToZipsSource(crosswalkBuild);
  if (!h3Source) {
    throw new Error('geo-index crosswalk build missing h3-r5-to-zips.json');
  }
  writeJson(result.zipH3IndexPath, readJson(h3Source));
  return result.zipH3IndexPath;
}
