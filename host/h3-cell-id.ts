import { compactH3CellId } from '@doppler-group/geokit/h3';

/** Venue locker cell ids — compact hex without trailing f padding. */
export function canonicalVenueH3CellId(cellId: string): string {
  return compactH3CellId(cellId);
}
