/**
 * Globe CDN shape route registry — counties, ZIPs, and state-nested county aliases.
 * Single source for path matching used by edge middleware and the shape viewer.
 */

import { canadaDivisionKind } from '../layers/canada-provinces.js';
import { normalizeShapesCdnPathname, resolveLegacyGeohashPath, resolveLegacyCellPath } from './edge-routes.js';
import {
  isShapesCdnLegacyCompatEnabled,
  resolveLegacyMarketsDmaPath,
  resolveLegacyUsDmaPath,
} from './legacy-compat.js';
import {
  isGlobeLogicalDivisionLayerCatalogPath,
  isGlobeLogicalCityShapePath,
  resolveGlobeLogicalCanonicalPath,
  resolveGlobeLogicalDistPath,
  resolveGlobeLogicalStoragePath,
} from './logical-routes.js';
import {
  compactH3CrosswalkResolutionFromCellId,
  globeH3CrosswalkStoragePath,
} from './h3-cell-id.js';

function canonicalH3CrosswalkPath(cellId: string, resolution?: string): string {
  const id = cellId.toLowerCase();
  if (resolution) return `/h3/r${resolution}/${id}`;
  const tier = compactH3CrosswalkResolutionFromCellId(id);
  if (tier === null) return `/h3/${id}`;
  return `/h3/r${tier}/${id}`;
}

function canonicalGeohashCrosswalkPath(geohash: string): string {
  const id = geohash.toLowerCase();
  return `/gh/p${id.length}/${id}`;
}

export type ShapesCdnShapeRouteKind =
  | 'county'
  | 'zip'
  | 'city-shape'
  | 'state-cities'
  | 'dma-market'
  | 'h3-crosswalk'
  | 'h3-bundle'
  | 'geohash-crosswalk';

export type ShapesCdnShapeRoute = {
  kind: ShapesCdnShapeRouteKind;
  match: RegExp;
  canonical: (match: RegExpExecArray) => string;
};

export const WAYSTONE_SHAPES_SHAPE_ROUTES: readonly ShapesCdnShapeRoute[] = [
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
    match: /^\/(?:country\/us\/place|us\/place)\/([a-z]{2})\/([a-z0-9][a-z0-9-]*)$/,
    canonical: (m) =>
      resolveGlobeLogicalCanonicalPath(`/country/us/place/${m[1]}/${m[2]}`) ??
      `/country/us/state/${m[1]}/city/${m[2]}`,
  },
  {
    kind: 'city-shape',
    match: /^\/(?:country\/ca\/place|ca\/place)\/([a-z]{2})\/([a-z0-9][a-z0-9-]*)$/,
    canonical: (m) =>
      resolveGlobeLogicalCanonicalPath(`/country/ca/place/${m[1]}/${m[2]}`) ??
      `/country/ca/${canadaDivisionKind(m[1])}/${m[1]}/city/${m[2]}`
  },
  {
    kind: 'state-cities',
    match: /^\/(?:country\/us\/state|us\/state)\/([a-z]{2})\/cities$/,
    canonical: (m) => `/country/us/state/${m[1]}/cities`,
  },
  {
    kind: 'dma-market',
    match: /^\/country\/us\/market\/dma\/(?!index$)([a-z0-9][a-z0-9-]*)$/,
    canonical: (m) => `/country/us/market/dma/${m[1]}`,
  },
  {
    kind: 'h3-crosswalk',
    match: /^\/h3\/r(\d+)\/([0-9a-f]+)$/,
    canonical: (m) => `/h3/r${m[1]}/${m[2]}`,
  },
  {
    kind: 'h3-crosswalk',
    match: /^\/h3\/(?!index$|layers$|r\d+\/)([0-9a-f]+)$/,
    canonical: (m) => canonicalH3CrosswalkPath(m[1]!),
  },
  {
    kind: 'h3-crosswalk',
    match: /^\/cell\/r(\d+)\/([0-9a-f]+)$/,
    canonical: (m) => `/h3/r${m[1]}/${m[2]}`,
  },
  {
    kind: 'h3-crosswalk',
    match: /^\/cell\/(?!index$|layers$|r\d+\/)([0-9a-f]+)$/,
    canonical: (m) => canonicalH3CrosswalkPath(m[1]!),
  },
  {
    kind: 'h3-bundle',
    match: /^\/h3\/(?!index$|layers$)([0-9a-f]+)\.json$/,
    canonical: (m) => `/h3/${m[1]}`,
  },
  {
    kind: 'h3-bundle',
    match: /^\/cell\/(?!index$|layers$)([0-9a-f]+)\.json$/,
    canonical: (m) => `/h3/${m[1]}`,
  },
  {
    kind: 'geohash-crosswalk',
    match: /^\/gh\/p(\d+)\/([0-9b-hjkmnp-z]+)$/,
    canonical: (m) => `/gh/p${m[1]}/${m[2]}`,
  },
  {
    kind: 'geohash-crosswalk',
    match: /^\/gh\/(?!p\d+\/)([0-9b-hjkmnp-z]+)$/,
    canonical: (m) => canonicalGeohashCrosswalkPath(m[1]!),
  },
  {
    kind: 'geohash-crosswalk',
    match: /^\/geohash\/p(\d+)\/([0-9b-hjkmnp-z]+)$/,
    canonical: (m) => `/gh/p${m[1]}/${m[2]}`,
  },
  {
    kind: 'geohash-crosswalk',
    match: /^\/geohash\/(?!p\d+\/)([0-9b-hjkmnp-z]+)$/,
    canonical: (m) => canonicalGeohashCrosswalkPath(m[1]!),
  },
] as const;

export const WAYSTONE_SHAPES_STATE_COUNTY_FIPS_RE =
  /^\/(?:country\/us\/state|us\/state)\/[a-z]{2}\/(\d{5})$/;

/** Per-US-state dissolved boundary shard: `/us/state/{code}.json`. */
export const WAYSTONE_SHAPES_STATE_BOUNDARY_JSON_RE =
  /^\/(?:country\/us\/state|us\/state)\/[a-z]{2}\.json$/;

/** Per-Canada province or territory dissolved boundary shard. */
export const WAYSTONE_SHAPES_CA_DIVISION_BOUNDARY_JSON_RE =
  /^\/(?:country\/ca\/(?:province|territory)|ca\/(?:province|territory))\/[a-z]{2}\.json$/;

/** @deprecated Use WAYSTONE_SHAPES_SHAPE_ROUTES */
export const WAYSTONE_SHAPES_COUNTY_FIPS_RE = WAYSTONE_SHAPES_SHAPE_ROUTES[0]!.match;

/** @deprecated Use WAYSTONE_SHAPES_SHAPE_ROUTES */
export const WAYSTONE_SHAPES_ZIP_CODE_RE = WAYSTONE_SHAPES_SHAPE_ROUTES[1]!.match;

export function matchShapesCdnShapeRoute(pathname: string): ShapesCdnShapeRoute | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  for (const route of WAYSTONE_SHAPES_SHAPE_ROUTES) {
    if (route.match.test(normalized)) return route;
  }
  return null;
}

export function resolveShapesCdnShapeCanonicalPath(pathname: string): string | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  let scoped = resolveLegacyGeohashPath(normalized) ?? resolveLegacyCellPath(normalized) ?? normalized;
  if (isShapesCdnLegacyCompatEnabled()) {
    const legacyUsDma = resolveLegacyUsDmaPath(scoped);
    const legacyMarkets = legacyUsDma ?? resolveLegacyMarketsDmaPath(scoped);
    if (legacyMarkets) scoped = legacyMarkets;
  }
  const logical = resolveGlobeLogicalCanonicalPath(scoped);
  if (logical) return logical;
  const route = matchShapesCdnShapeRoute(scoped);
  if (!route) return null;
  const match = route.match.exec(scoped);
  return match ? route.canonical(match) : null;
}



/** Redirect short crosswalk paths (`/h3/{id}`, `/gh/{hash}`) to tier-canonical URLs. */
export function resolveShapesCdnTierCanonicalRedirectPath(pathname: string): string | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  const jsonSuffix = normalized.endsWith('.json');
  if (jsonSuffix) {
    const bundleJson = /^\/h3\/(?!index|layers|r\d+\/)([0-9a-f]+)\.json$/.exec(normalized);
    if (bundleJson?.[1] && bundleJson[1].length <= 4) return null;
  }

  const lookupPath = jsonSuffix ? normalized.slice(0, -'.json'.length) : normalized;
  const mappedPath =
    resolveLegacyUsDmaPath(lookupPath) ??
    resolveLegacyGeohashPath(lookupPath) ?? resolveLegacyCellPath(lookupPath) ?? lookupPath;
  const route = matchShapesCdnShapeRoute(mappedPath);
  if (route?.kind !== 'h3-crosswalk' && route?.kind !== 'geohash-crosswalk') return null;

  const canonical = resolveShapesCdnShapeCanonicalPath(lookupPath);
  if (!canonical || canonical === mappedPath) return null;
  return jsonSuffix ? `${canonical}.json` : canonical;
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
  if (WAYSTONE_SHAPES_STATE_BOUNDARY_JSON_RE.test(normalized)) return normalized;
  if (WAYSTONE_SHAPES_CA_DIVISION_BOUNDARY_JSON_RE.test(normalized)) return normalized;
  return null;
}

export function isShapesCdnStateBoundaryShapePath(pathname: string): boolean {
  return resolveShapesCdnStateBoundaryJsonPath(pathname) !== null;
}

export function resolveShapesCdnStateCountyPath(pathname: string): string | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  const match = WAYSTONE_SHAPES_STATE_COUNTY_FIPS_RE.exec(normalized);
  if (!match?.[1]) return null;
  return `/country/us/county/${match[1]}`;
}

export function resolveShapesCdnShapeStoragePath(shapePath: string): string {
  const canonicalShapePath = resolveShapesCdnShapeCanonicalPath(shapePath) ?? shapePath;
  const logicalDist = resolveGlobeLogicalDistPath(canonicalShapePath);
  if (logicalDist) return logicalDist;
  const logicalStorage = resolveGlobeLogicalStoragePath(canonicalShapePath);
  if (logicalStorage) return logicalStorage;
  const route = matchShapesCdnShapeRoute(canonicalShapePath);
  if (route?.kind === 'geohash-crosswalk') {
    const tierGhMatch = /^\/gh\/p(\d+)\/([0-9b-hjkmnp-z]+)$/.exec(canonicalShapePath);
    if (tierGhMatch) return `/gh/p${tierGhMatch[1]}/${tierGhMatch[2]}.json`;
    const ghMatch = /^\/gh\/([0-9b-hjkmnp-z]+)$/.exec(canonicalShapePath);
    if (ghMatch) return `/gh/p${ghMatch[1]!.length}/${ghMatch[1]}.json`;
    return `${canonicalShapePath}.json`;
  }
  if (route?.kind === 'h3-crosswalk') {
    const tierH3Match = /^\/h3\/r(\d+)\/([0-9a-f]+)$/.exec(canonicalShapePath);
    if (tierH3Match) return `/h3/r${tierH3Match[1]}/${tierH3Match[2]}.json`;
    const h3Match = /^\/h3\/([0-9a-f]+)$/.exec(canonicalShapePath);
    if (h3Match) {
      const crosswalk = globeH3CrosswalkStoragePath(h3Match[1]!);
      if (crosswalk) return crosswalk;
    }
    return `${canonicalShapePath}.json`;
  }
  if (route?.kind === 'h3-bundle') {
    const bundleMatch = /^\/h3\/([0-9a-f]+)$/.exec(canonicalShapePath);
    if (bundleMatch) {
      const crosswalk = globeH3CrosswalkStoragePath(bundleMatch[1]!);
      if (crosswalk) return crosswalk;
      return `/h3/${bundleMatch[1]}.json`;
    }
    return `${canonicalShapePath}.json`;
  }
  if (route?.kind === 'dma-market') {
    return `${canonicalShapePath}.json`;
  }
  return canonicalShapePath;
}

export function resolveShapesCdnJsonShapePath(pathname: string): string | null {
  if (!pathname.endsWith('.json')) return null;
  const bundleJson = /^\/h3\/(?!index|layers)([0-9a-f]+)\.json$/.exec(pathname);
  if (bundleJson?.[1] && bundleJson[1].length <= 4) return pathname;
  const stateBoundary = resolveShapesCdnStateBoundaryJsonPath(pathname);
  if (stateBoundary) return stateBoundary;
  const withoutJson = pathname.slice(0, -'.json'.length);
  const legacyJson = resolveLegacyGeohashPath(withoutJson) ?? withoutJson;
  if (legacyJson.endsWith('/index')) {
    const catalogPath = legacyJson.slice(0, -'/index'.length);
    if (isGlobeLogicalDivisionLayerCatalogPath(catalogPath)) return null;
  }
  const stateCountyPath = resolveShapesCdnStateCountyPath(legacyJson);
  if (stateCountyPath) return resolveShapesCdnShapeStoragePath(stateCountyPath);
  const canonical = resolveShapesCdnShapeCanonicalPath(legacyJson);
  if (!canonical) return null;
  const route = matchShapesCdnShapeRoute(canonical);
  if (
    route?.kind === 'dma-market' ||
    route?.kind === 'h3-crosswalk' ||
    route?.kind === 'h3-bundle' ||
    route?.kind === 'geohash-crosswalk'
  ) {
    return canonical;
  }
  return resolveShapesCdnShapeStoragePath(canonical);
}
