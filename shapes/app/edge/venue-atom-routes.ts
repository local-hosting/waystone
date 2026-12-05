/**
 * Globe CDN venue H3 atom routes — small JSON payloads (not GeoJSON shapes).
 * On disk: extensionless files under /us/venues/h3/{cell}.
 * Public URL: /us/venues/h3/{cell} (HTML preview) or `.json` / Accept: application/json.
 */

import { canonicalVenueH3CellId } from './h3-cell-id.js';
import { normalizeShapesCdnPathname } from './edge-routes.js';

export const WAYSTONE_SHAPES_VENUE_H3_ATOM_RE = /^\/us\/venues\/h3\/([0-9a-f]+)$/;

export function resolveShapesCdnVenueH3AtomPath(pathname: string): string | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  const match = WAYSTONE_SHAPES_VENUE_H3_ATOM_RE.exec(normalized);
  if (!match?.[1]) return null;
  const cell = canonicalVenueH3CellId(match[1]);
  if (!/^[0-9a-f]+$/.test(cell)) return null;
  return `/us/venues/h3/${cell}`;
}

export function isShapesCdnVenueH3AtomPath(pathname: string): boolean {
  return resolveShapesCdnVenueH3AtomPath(pathname) !== null;
}

export function resolveShapesCdnJsonVenueH3AtomPath(pathname: string): string | null {
  if (!pathname.endsWith('.json')) return null;
  return resolveShapesCdnVenueH3AtomPath(pathname.slice(0, -'.json'.length));
}
