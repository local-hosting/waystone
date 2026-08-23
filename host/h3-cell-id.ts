import { compactH3CellId } from '@geokit/core/h3';

/** Venue locker cell ids — compact hex without trailing f padding. */
export function canonicalVenueH3CellId(cellId: string): string {
  return compactH3CellId(cellId);
}


/** Pad compact H3 ids with trailing zeros for fixed-width browse labels within a tier. */
export function padCompactH3CellIdForDisplay(cellId: string, targetLength: number): string {
  const normalized = cellId.trim().toLowerCase();
  if (!normalized || targetLength <= 0) return normalized;
  if (normalized.length >= targetLength) return normalized;
  return normalized + '0'.repeat(targetLength - normalized.length);
}
