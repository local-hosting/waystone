/**
 * Edge-safe H3 cell id helpers for middleware (no @geokit/core or h3-js).
 */

const H3_INDEX_HEX_LEN = 15;

/** Max compact id length per resolution tier in published crosswalk indexes. */
export const COMPACT_H3_TIER_DISPLAY_LENGTH: Record<number, number> = {
  0: 4,
  1: 5,
  2: 6,
  3: 6,
  4: 7,
  5: 8,
};

export function compactH3CellId(cellId: string): string {
  const normalized = cellId.trim().toLowerCase();
  const compact = normalized.replace(/f+$/i, '');
  return compact || normalized;
}

export function expandH3CellId(cellId: string): string {
  const normalized = cellId.trim().toLowerCase();
  if (normalized.length >= H3_INDEX_HEX_LEN) {
    return normalized.slice(0, H3_INDEX_HEX_LEN);
  }
  return normalized.padEnd(H3_INDEX_HEX_LEN, 'f');
}

/** Venue locker cell ids — compact hex without trailing f padding. */
export function canonicalVenueH3CellId(cellId: string): string {
  return compactH3CellId(cellId);
}

/** Crosswalk tier resolution for a compact published cell id. */
export function compactH3CrosswalkResolutionFromCellId(cellId: string): number | null {
  const id = cellId.trim().toLowerCase();
  if (!id) return null;
  const matches = Object.entries(COMPACT_H3_TIER_DISPLAY_LENGTH)
    .filter(([, displayLen]) => displayLen === id.length)
    .map(([resolution]) => Number(resolution));
  if (matches.length === 0) return null;
  return matches[0]!;
}

export function globeH3CrosswalkStoragePath(cellId: string): string | null {
  const resolution = compactH3CrosswalkResolutionFromCellId(cellId);
  if (resolution === null) return null;
  const id = cellId.trim().toLowerCase();
  return `/h3/r${resolution}/${id}.json`;
}
