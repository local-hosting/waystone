/**
 * Read brand facet indexes from places-data build/public/brands (sc-feeds output).
 */

import * as fs from 'fs';
import * as path from 'path';
import { readJson } from '../fs/io.js';
import { GEO_PIPELINE_ROOT } from '../repo-paths.js';
import type {
  PlatformBrandColors,
  PlatformBrandLabels,
  PlatformBrandsIndex,
} from '../lockers/types/venues-catalog.js';

function placesDataPublicDirs(buildRoot: string): string[] {
  return ['public'].map((tier) => path.join(buildRoot, tier));
}

/** Resolve places-data build/public directory. */
export function resolvePlacesDataPublicDir(): string | null {
  const envPublic = process.env.PLACES_DATA_PUBLIC_DIR?.trim();
  const envRoot = process.env.PLACES_DATA_BUILD?.trim();
  const siblingBuild = path.resolve(GEO_PIPELINE_ROOT, '../../../places-data/build');
  const candidates = [
    envPublic,
    ...(envRoot ? placesDataPublicDirs(envRoot) : []),
    ...placesDataPublicDirs(siblingBuild),
    ...placesDataPublicDirs(path.resolve(process.cwd(), '../../places-data/build')),
    ...placesDataPublicDirs(path.resolve(process.cwd(), '../places-data/build')),
  ].filter((value): value is string => Boolean(value?.trim()));

  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'brands', 'index.json'))) {
      return dir;
    }
  }
  return null;
}

export function venuesBrandsBuildReady(): boolean {
  return resolvePlacesDataPublicDir() !== null;
}

function readBrandJsonFile<T>(filename: string): T | null {
  const publicDir = resolvePlacesDataPublicDir();
  if (!publicDir) return null;
  const filePath = path.join(publicDir, 'brands', filename);
  if (!fs.existsSync(filePath)) return null;
  return readJson<T>(filePath);
}

export function readPlacesDataBrandsIndex(): PlatformBrandsIndex | null {
  const raw = readBrandJsonFile<PlatformBrandsIndex>('index.json');
  if (!raw || typeof raw !== 'object') return null;
  return raw;
}

export function readPlacesDataBrandColors(): PlatformBrandColors | null {
  return readBrandJsonFile<PlatformBrandColors>('colors.json');
}

export function readPlacesDataBrandLabels(): PlatformBrandLabels | null {
  return readBrandJsonFile<PlatformBrandLabels>('labels.json');
}
