/**
 * Copy us-geo-index crosswalk build artifacts into Globe CDN dist layout.
 */

import * as fs from 'fs';
import * as path from 'path';
import { GEOREF_BUILD, GEO_INDEX_BUILD } from '../repo-paths.js';
import { copyFileIfStale, ensureDir, readJson, writeJson } from '../fs/io.js';
import { globeCountryRelPath } from '../../../host/paths-node.js';

const US_CROSSWALK_STEMS = [
  'county-to-dma',
  'dma-region',
  'dma-to-counties',
  'place-to-dma',
  'zip-to-h3-r5',
  'h3-to-dma',
] as const;

export type CopyUsGeoIndexToDistOptions = {
  destRoot: string;
  georefBuild?: string;
};

export type CopyUsGeoIndexToDistResult = {
  zipH3IndexPath: string;
  crosswalkPaths: string[];
  skipped: string[];
};

function copyJsonFile(src: string, dest: string): boolean {
  return copyFileIfStale(src, dest);
}

function resolveH3R5ToZipsSource(georefBuild: string): string | null {
  const geoH3Src = path.join(GEO_INDEX_BUILD, 'crosswalks', 'h3-r5-to-zips.json');
  if (fs.existsSync(geoH3Src)) return geoH3Src;
  const legacyH3Src = path.join(georefBuild, 'crosswalks', 'h3-r5-to-zips.json');
  if (fs.existsSync(legacyH3Src)) return legacyH3Src;
  return null;
}

export function copyUsGeoIndexToDist(
  options: CopyUsGeoIndexToDistOptions
): CopyUsGeoIndexToDistResult {
  const georefBuild = options.georefBuild ?? GEOREF_BUILD;
  const crosswalksDir = path.join(georefBuild, 'crosswalks');
  const indexesDir = path.join(options.destRoot, globeCountryRelPath('us', 'indexes'));
  const crosswalkDestDir = path.join(indexesDir, 'crosswalks');
  ensureDir(crosswalkDestDir);

  const skipped: string[] = [];
  const crosswalkPaths: string[] = [];

  const zipH3Dest = path.join(indexesDir, 'zip-h3-index.json');
  const h3Source = resolveH3R5ToZipsSource(georefBuild);
  if (h3Source) {
    copyFileIfStale(h3Source, zipH3Dest);
  } else {
    skipped.push('h3-r5-to-zips.json');
  }

  for (const stem of US_CROSSWALK_STEMS) {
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
  georefBuild: string,
  destRoot: string
): string {
  const result = copyUsGeoIndexToDist({ destRoot, georefBuild });
  const h3Source = resolveH3R5ToZipsSource(georefBuild);
  if (!h3Source) {
    throw new Error('geo-index crosswalk build missing h3-r5-to-zips.json');
  }
  writeJson(result.zipH3IndexPath, readJson(h3Source));
  return result.zipH3IndexPath;
}
