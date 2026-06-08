/**
 * Globe CDN shape route registry — counties, ZIPs, and state-nested county aliases.
 * Single source for path matching used by edge middleware and the shape viewer.
 */

import { normalizeGlobeCdnPathname } from './edge-routes.js';

export type GlobeCdnShapeRouteKind = 'county' | 'zip' | 'state-cities' | 'dma-market';

export type GlobeCdnShapeRoute = {
  kind: GlobeCdnShapeRouteKind;
  match: RegExp;
  canonical: (match: RegExpExecArray) => string;
};

export const GLOBE_CDN_SHAPE_ROUTES: readonly GlobeCdnShapeRoute[] = [
  {
    kind: 'county',
    match: /^\/us\/county\/(\d{5})$/,
    canonical: (m) => `/us/county/${m[1]}`,
  },
  {
    kind: 'zip',
    match: /^\/us\/zip\/(\d{5})$/,
    canonical: (m) => `/us/zip/${m[1]}`,
  },
  {
    kind: 'state-cities',
    match: /^\/us\/state\/([a-z]{2})\/cities$/,
    canonical: (m) => `/us/state/${m[1]}/cities`,
  },
  {
    kind: 'dma-market',
    match: /^\/markets\/dma\/(?!index$)([a-z0-9][a-z0-9-]*)$/,
    canonical: (m) => `/markets/dma/${m[1]}`,
  },
] as const;

export const GLOBE_CDN_STATE_COUNTY_FIPS_RE = /^\/us\/state\/[a-z]{2}\/(\d{5})$/;

/** @deprecated Use GLOBE_CDN_SHAPE_ROUTES */
export const GLOBE_CDN_COUNTY_FIPS_RE = GLOBE_CDN_SHAPE_ROUTES[0]!.match;

/** @deprecated Use GLOBE_CDN_SHAPE_ROUTES */
export const GLOBE_CDN_ZIP_CODE_RE = GLOBE_CDN_SHAPE_ROUTES[1]!.match;

export function matchGlobeCdnShapeRoute(pathname: string): GlobeCdnShapeRoute | null {
  const normalized = normalizeGlobeCdnPathname(pathname);
  for (const route of GLOBE_CDN_SHAPE_ROUTES) {
    if (route.match.test(normalized)) return route;
  }
  return null;
}

export function resolveGlobeCdnShapeCanonicalPath(pathname: string): string | null {
  const normalized = normalizeGlobeCdnPathname(pathname);
  const route = matchGlobeCdnShapeRoute(normalized);
  if (!route) return null;
  const match = route.match.exec(normalized);
  return match ? route.canonical(match) : null;
}

export function isGlobeCdnShapeRouteKind(
  pathname: string,
  kind: GlobeCdnShapeRouteKind
): boolean {
  return matchGlobeCdnShapeRoute(pathname)?.kind === kind;
}

export function isGlobeCdnSingleShapePath(pathname: string): boolean {
  return matchGlobeCdnShapeRoute(pathname) !== null;
}

export function resolveGlobeCdnStateCountyPath(pathname: string): string | null {
  const normalized = normalizeGlobeCdnPathname(pathname);
  const match = GLOBE_CDN_STATE_COUNTY_FIPS_RE.exec(normalized);
  if (!match?.[1]) return null;
  return `/us/county/${match[1]}`;
}

export function resolveGlobeCdnShapeStoragePath(canonicalShapePath: string): string {
  const route = matchGlobeCdnShapeRoute(canonicalShapePath);
  if (route?.kind === 'dma-market') {
    return `${canonicalShapePath}.json`;
  }
  return canonicalShapePath;
}

export function resolveGlobeCdnJsonShapePath(pathname: string): string | null {
  if (!pathname.endsWith('.json')) return null;
  const withoutJson = pathname.slice(0, -'.json'.length);
  const stateCountyPath = resolveGlobeCdnStateCountyPath(withoutJson);
  if (stateCountyPath) return stateCountyPath;
  return resolveGlobeCdnShapeCanonicalPath(withoutJson);
}
