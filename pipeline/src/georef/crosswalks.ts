/**
 * H3 ↔ ZCTA crosswalk builders — @corio-platforms/geokit (h3ToParent, validateH3).
 * Shared across crosswalk, shard, and related compile steps.
 */

import { h3ToParent, validateH3 } from '@corio-platforms/geokit';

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
