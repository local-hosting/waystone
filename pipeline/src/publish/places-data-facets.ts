/**
 * Read facet indexes from places-data build tiers (publish-time only).
 */
import * as fs from 'fs';
import * as path from 'path';
import { readJson } from '../fs/io.js';
import { GEO_PIPELINE_ROOT } from '../repo-paths.js';

export type PlatformServicesIndex = Record<string, Record<string, string[]>>;
export type PlatformRatingsIndex = Record<string, Record<string, string[]>>;
export type AccountCohortsIndex = Record<string, Record<string, string[]>>;

export type AccountSegmentsIndex = {
  byVenue?: Record<
    string,
    Record<string, { primary?: string; secondary?: string }>
  >;
  [key: string]: unknown;
};

function placesDataBuildRoots(): string[] {
  const envRoot = process.env.PLACES_DATA_BUILD?.trim();
  const siblingBuild = path.resolve(GEO_PIPELINE_ROOT, '../../../places-data/build');
  return [
    ...(envRoot ? [envRoot] : []),
    siblingBuild,
    path.resolve(process.cwd(), '../../places-data/build'),
    path.resolve(process.cwd(), '../places-data/build'),
  ].filter(Boolean);
}

function resolvePlacesDataBuildRoot(): string | null {
  for (const root of placesDataBuildRoots()) {
    if (
      fs.existsSync(path.join(root, 'public', 'services', 'index.json')) ||
      fs.existsSync(path.join(root, 'internal', 'cohorts', 'index.json')) ||
      fs.existsSync(path.join(root, 'admin', 'segments', 'index.json'))
    ) {
      return root;
    }
  }
  return null;
}

function readTierJson<T>(
  tier: 'public' | 'internal' | 'admin',
  segments: string[]
): T | null {
  const root = resolvePlacesDataBuildRoot();
  if (!root) return null;
  const filePath = path.join(root, tier, ...segments);
  if (!fs.existsSync(filePath)) return null;
  return readJson<T>(filePath);
}

export function venuesFacetsBuildReady(): boolean {
  return resolvePlacesDataBuildRoot() !== null;
}

export function readPlacesDataServicesIndex(): PlatformServicesIndex | null {
  const raw = readTierJson<PlatformServicesIndex>('public', [
    'services',
    'index.json',
  ]);
  if (!raw || typeof raw !== 'object') return null;
  return raw;
}

export function readPlacesDataRatingsIndex(): PlatformRatingsIndex | null {
  const raw = readTierJson<PlatformRatingsIndex>('public', [
    'ratings',
    'index.json',
  ]);
  if (!raw || typeof raw !== 'object') return null;
  return raw;
}

export function readPlacesDataCohortsIndex(): AccountCohortsIndex | null {
  const raw = readTierJson<AccountCohortsIndex>('internal', [
    'cohorts',
    'index.json',
  ]);
  if (!raw || typeof raw !== 'object') return null;
  return raw;
}

export function readPlacesDataSegmentsIndex(): AccountSegmentsIndex | null {
  const raw = readTierJson<AccountSegmentsIndex>('admin', [
    'segments',
    'index.json',
  ]);
  if (!raw || typeof raw !== 'object') return null;
  return raw;
}
