/**
 * H3 ↔ ZCTA crosswalk builders — @local-hosting/waystone/core (h3ToParent, validateH3).
 * Shared across crosswalk, shard, and related compile steps.
 */

import { h3ToChildren, h3ToParent, validateH3 } from '@local-hosting/waystone/h3';
import { buildGeohashNativeFromH3 } from './geohash-native.js';
import { rollupGeohashMap } from '@local-hosting/waystone/core/geohash';

export type H3ToZips = Record<string, string[]>;

export function invertH3ToZips(h3ToZips: H3ToZips): Record<string, string> {
  const zipToH3: Record<string, string> = {};
  for (const [h3, zips] of Object.entries(h3ToZips)) {
    for (const zip of zips) {
      if (!zipToH3[zip]) zipToH3[zip] = h3;
    }
  }
  return zipToH3;
}

export function rollupH3ToZips(
  h3ToZips: H3ToZips,
  parentResolution: number
): Record<string, string[]> {
  const byCell = new Map<string, Set<string>>();

  for (const [h3r5, zips] of Object.entries(h3ToZips)) {
    if (!validateH3(h3r5)) continue;
    const cell = h3ToParent(h3r5, parentResolution);
    let set = byCell.get(cell);
    if (!set) {
      set = new Set();
      byCell.set(cell, set);
    }
    for (const zip of zips) set.add(zip);
  }

  const out: Record<string, string[]> = {};
  for (const [cell, set] of byCell) {
    out[cell] = [...set].sort();
  }
  return out;
}

export function zipToH3ParentCell(
  zip: string,
  h3OnRow: unknown,
  zipToH3R5: Record<string, string>,
  parentResolution: number
): string | null {
  const h3r5 =
    typeof h3OnRow === 'string' && h3OnRow.length > 0 ? h3OnRow : zipToH3R5[zip];
  if (!h3r5 || !validateH3(h3r5)) return null;
  try {
    return h3ToParent(h3r5, parentResolution);
  } catch {
    return null;
  }
}


export type GeohashToZips = Record<string, string[]>;

export function rollupGeohashToZips(
  geohashToZips: GeohashToZips,
  parentPrecision: number
): Record<string, string[]> {
  return rollupGeohashMap(geohashToZips, parentPrecision);
}

/** Roll up or refine native H3 cell→ZIP index to any h3-js resolution. */
export function resolveH3ToZipsAtResolution(
  nativeH3ToZips: H3ToZips,
  resolution: number,
  nativeResolution: number
): H3ToZips {
  if (resolution === nativeResolution) return nativeH3ToZips;
  if (resolution < nativeResolution) {
    return rollupH3ToZips(nativeH3ToZips, resolution);
  }

  const byCell = new Map<string, Set<string>>();
  for (const [h3, zips] of Object.entries(nativeH3ToZips)) {
    if (!validateH3(h3) || zips.length === 0) continue;
    let children: string[];
    try {
      children = h3ToChildren(h3, resolution);
    } catch {
      continue;
    }
    for (const child of children) {
      let bucket = byCell.get(child);
      if (!bucket) {
        bucket = new Set<string>();
        byCell.set(child, bucket);
      }
      for (const zip of zips) bucket.add(zip);
    }
  }

  const out: H3ToZips = {};
  for (const [cell, bucket] of byCell) {
    out[cell] = [...bucket].sort();
  }
  return out;
}

/** Roll up or refine native geohash cell→ZIP index to any waystone precision. */
export function resolveGeohashToZipsAtPrecision(
  h3ToZips: H3ToZips,
  nativeGeohashToZips: GeohashToZips,
  precision: number,
  nativePrecision: number
): GeohashToZips {
  if (precision === nativePrecision) return nativeGeohashToZips;
  if (precision < nativePrecision) {
    return rollupGeohashToZips(nativeGeohashToZips, precision);
  }
  return buildGeohashNativeFromH3(h3ToZips, precision);
}
