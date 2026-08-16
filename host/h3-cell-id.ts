import { compactH3CellId } from '@doppler-group/geokit/h3';

export {
  compactH3CellId,
  expandH3CellId,
  normalizeH3CellToResolution,
} from '@doppler-group/geokit/h3';

/** Canonical venue atom id — compact form (no trailing `f` padding). */
export function canonicalVenueH3CellId(cellId: string): string {
  return compactH3CellId(cellId);
}
