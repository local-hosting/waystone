/**
 * Read labeled venue geopoints from places-data build (external/public venues).
 */

import * as fs from 'fs';
import * as path from 'path';
import { readJson } from '../fs/io.js';
import {
  listVenueBrandDirs,
  resolvePlacesDataVenuesDir,
} from '../export/export-venue-geopoints.js';

export type VenueGeopointsFeatureCollection = {
  type: 'FeatureCollection';
  features: unknown[];
};

export function venuesGeopointsBuildReady(): boolean {
  return resolvePlacesDataVenuesDir() !== null;
}

export function listVenueBrandSlugs(options?: {
  brandSlugs?: string[];
  limit?: number;
}): string[] {
  const dir = resolvePlacesDataVenuesDir();
  if (!dir) return [];
  let slugs =
    options?.brandSlugs?.map((slug) => slug.trim().toLowerCase()) ??
    listVenueBrandDirs(dir);
  slugs = [...new Set(slugs)].sort();
  if (options?.limit !== undefined && options.limit >= 0) {
    slugs = slugs.slice(0, options.limit);
  }
  return slugs;
}

export function readPlacesDataVenueGeopoints(
  brandSlug: string
): VenueGeopointsFeatureCollection | null {
  const dir = resolvePlacesDataVenuesDir();
  if (!dir) return null;
  const slug = brandSlug.trim().toLowerCase();
  if (!slug) return null;
  const filePath = path.join(dir, slug, 'index.json');
  if (!fs.existsSync(filePath)) return null;
  const raw = readJson<unknown>(filePath);
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  if (record.type !== 'FeatureCollection' || !Array.isArray(record.features)) {
    return null;
  }
  return raw as VenueGeopointsFeatureCollection;
}
