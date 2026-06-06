/**
 * Globe CDN venue H3 atom routes — small JSON payloads (not GeoJSON shapes).
 * On disk: extensionless files under /us/venues/h3/{cell}.
 * Public URL: /us/venues/h3/{cell}.json (middleware serves with application/json).
 */

import { normalizeGlobeCdnPathname } from './edge-routes.js';

export const GLOBE_CDN_VENUE_H3_ATOM_RE = /^\/us\/venues\/h3\/([0-9a-f]+)$/;

export function resolveGlobeCdnVenueH3AtomPath(pathname: string): string | null {
  const normalized = normalizeGlobeCdnPathname(pathname);
  const match = GLOBE_CDN_VENUE_H3_ATOM_RE.exec(normalized);
  if (!match?.[1]) return null;
  return `/us/venues/h3/${match[1]}`;
}

export function isGlobeCdnVenueH3AtomPath(pathname: string): boolean {
  return resolveGlobeCdnVenueH3AtomPath(pathname) !== null;
}

export function resolveGlobeCdnJsonVenueH3AtomPath(pathname: string): string | null {
  if (!pathname.endsWith('.json')) return null;
  return resolveGlobeCdnVenueH3AtomPath(pathname.slice(0, -'.json'.length));
}
