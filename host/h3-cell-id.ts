/**
 * H3 cell id normalization for census CDN indexes (market-cells ↔ zip-h3-index).
 */

const H3_INDEX_HEX_LEN = 15;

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

/** Canonical venue atom id — compact form (no trailing `f` padding). */
export function canonicalVenueH3CellId(cellId: string): string {
  return compactH3CellId(cellId);
}
