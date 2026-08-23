/**
 * Globe CDN shape route registry — counties, ZIPs, and state-nested county aliases.
 * Single source for path matching used by edge middleware and the shape viewer.
 */

import { normalizeShapesCdnPathname } from './edge-routes.js';
import {
  isGlobeLogicalDivisionLayerCatalogPath,
  isGlobeLogicalCityShapePath,
  resolveGlobeLogicalCanonicalPath,
  resolveGlobeLogicalDistPath,
  resolveGlobeLogicalStoragePath,
} from './logical-routes.js';

export type ShapesCdnShapeRouteKind =
  | 'county'
  | 'zip'
  | 'city-shape'
  | 'state-cities'
  | 'dma-market'
  | 'cell-crosswalk'
  | 'cell-bundle';

export type ShapesCdnShapeRoute = {
  kind: ShapesCdnShapeRouteKind;
  match: RegExp;
  canonical: (match: RegExpExecArray) => string;
};

export const FW_SHAPES_SHAPE_ROUTES: readonly ShapesCdnShapeRoute[] = [
  {
    kind: 'county',
    match: /^\/(?:country\/us\/county|us\/county)\/(\d{5})$/,
    canonical: (m) => `/country/us/county/${m[1]}`,
  },
  {
    kind: 'zip',
    match: /^\/(?:country\/us\/zip|us\/zip)\/(\d{5})$/,
    canonical: (m) => `/country/us/zip/${m[1]}`,
  },
  {
    kind: 'city-shape',
    match: /^\/us\/place\/([a-z]{2})\/([a-z0-9][a-z0-9-]*)$/,
    canonical: (m) =>
      resolveGlobeLogicalCanonicalPath(`/us/place/${m[1]}/${m[2]}`) ??
      `/us/place/${m[1]}/${m[2]}`,
  },
  {
    kind: 'city-shape',
    match: /^\/ca\/place\/([a-z]{2})\/([a-z0-9][a-z0-9-]*)$/,
    canonical: (m) =>
      resolveGlobeLogicalCanonicalPath(`/ca/place/${m[1]}/${m[2]}`) ??
      `/ca/place/${m[1]}/${m[2]}`,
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
  {
    kind: 'cell-crosswalk',
    match: /^\/cell\/(r\d+)\/([0-9a-f]+)$/,
    canonical: (m) => `/cell/${m[1]}/${m[2]}`,
  },
  {
    kind: 'cell-bundle',
    match: /^\/cell\/(?!index$|layers$)([0-9a-f]+)$/,
    canonical: (m) => `/cell/${m[1]}`,
  },
] as const;

export const FW_SHAPES_STATE_COUNTY_FIPS_RE =
  /^\/(?:country\/us\/state|us\/state)\/[a-z]{2}\/(\d{5})$/;

/** Per-US-state dissolved boundary shard: `/us/state/{code}.json`. */
export const FW_SHAPES_STATE_BOUNDARY_JSON_RE =
  /^\/(?:country\/us\/state|us\/state)\/[a-z]{2}\.json$/;

/** Per-Canada province or territory dissolved boundary shard. */
export const FW_SHAPES_CA_DIVISION_BOUNDARY_JSON_RE =
  /^\/(?:country\/ca\/(?:province|territory)|ca\/(?:province|territory))\/[a-z]{2}\.json$/;

/** @deprecated Use FW_SHAPES_SHAPE_ROUTES */
export const FW_SHAPES_COUNTY_FIPS_RE = FW_SHAPES_SHAPE_ROUTES[0]!.match;

/** @deprecated Use FW_SHAPES_SHAPE_ROUTES */
export const FW_SHAPES_ZIP_CODE_RE = FW_SHAPES_SHAPE_ROUTES[1]!.match;

export function matchShapesCdnShapeRoute(pathname: string): ShapesCdnShapeRoute | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  for (const route of FW_SHAPES_SHAPE_ROUTES) {
    if (route.match.test(normalized)) return route;
  }
  return null;
}

export function resolveShapesCdnShapeCanonicalPath(pathname: string): string | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  const logical = resolveGlobeLogicalCanonicalPath(normalized);
  if (logical) return logical;
  const route = matchShapesCdnShapeRoute(normalized);
  if (!route) return null;
  const match = route.match.exec(normalized);
  return match ? route.canonical(match) : null;
}

export function isShapesCdnShapeRouteKind(
  pathname: string,
  kind: ShapesCdnShapeRouteKind
): boolean {
  return matchShapesCdnShapeRoute(pathname)?.kind === kind;
}

export function isShapesCdnSingleShapePath(pathname: string): boolean {
  if (isShapesCdnStateBoundaryShapePath(pathname)) return true;
  if (isGlobeLogicalCityShapePath(pathname)) return true;
  return matchShapesCdnShapeRoute(pathname) !== null;
}

export function resolveShapesCdnStateBoundaryJsonPath(pathname: string): string | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  if (FW_SHAPES_STATE_BOUNDARY_JSON_RE.test(normalized)) return normalized;
  if (FW_SHAPES_CA_DIVISION_BOUNDARY_JSON_RE.test(normalized)) return normalized;
  return null;
}

export function isShapesCdnStateBoundaryShapePath(pathname: string): boolean {
  return resolveShapesCdnStateBoundaryJsonPath(pathname) !== null;
}

export function resolveShapesCdnStateCountyPath(pathname: string): string | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  const match = FW_SHAPES_STATE_COUNTY_FIPS_RE.exec(normalized);
  if (!match?.[1]) return null;
  return `/country/us/county/${match[1]}`;
}

export function resolveShapesCdnShapeStoragePath(canonicalShapePath: string): string {
  const logicalDist = resolveGlobeLogicalDistPath(canonicalShapePath);
  if (logicalDist) return logicalDist;
  const logicalStorage = resolveGlobeLogicalStoragePath(canonicalShapePath);
  if (logicalStorage) return logicalStorage;
  const route = matchShapesCdnShapeRoute(canonicalShapePath);
  if (
    route?.kind === 'dma-market' ||
    route?.kind === 'cell-crosswalk' ||
    route?.kind === 'cell-bundle'
  ) {
    return `${canonicalShapePath}.json`;
  }
  return canonicalShapePath;
}

export function resolveShapesCdnJsonShapePath(pathname: string): string | null {
  if (!pathname.endsWith('.json')) return null;
  const stateBoundary = resolveShapesCdnStateBoundaryJsonPath(pathname);
  if (stateBoundary) return stateBoundary;
  const withoutJson = pathname.slice(0, -'.json'.length);
  if (withoutJson.endsWith('/index')) {
    const catalogPath = withoutJson.slice(0, -'/index'.length);
    if (isGlobeLogicalDivisionLayerCatalogPath(catalogPath)) return null;
  }
  const stateCountyPath = resolveShapesCdnStateCountyPath(withoutJson);
  if (stateCountyPath) return resolveShapesCdnShapeStoragePath(stateCountyPath);
  const canonical = resolveShapesCdnShapeCanonicalPath(withoutJson);
  if (!canonical) return null;
  const route = matchShapesCdnShapeRoute(canonical);
  if (
    route?.kind === 'dma-market' ||
    route?.kind === 'cell-crosswalk' ||
    route?.kind === 'cell-bundle'
  ) {
    return canonical;
  }
  return resolveShapesCdnShapeStoragePath(canonical);
}
