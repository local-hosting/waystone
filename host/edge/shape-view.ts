/**
 * Globe CDN shape paths and content negotiation helpers.
 */

import type { GlobeCdnEdgeRoutes } from './edge-routes.js';
import { isGlobeCdnBrowsePath } from './browse-view.js';
import {
  GLOBE_CDN_LEGACY_REWRITES,
  matchPatternRewrite,
  normalizeGlobeCdnPathname,
  resolveGlobeCdnIndexPath,
  resolveGlobeCdnShortAliasPath,
} from './edge-routes.js';
import {
  GLOBE_CDN_COUNTY_FIPS_RE,
  GLOBE_CDN_SHAPE_ROUTES,
  GLOBE_CDN_STATE_COUNTY_FIPS_RE,
  GLOBE_CDN_ZIP_CODE_RE,
  isGlobeCdnShapeRouteKind,
  isGlobeCdnSingleShapePath,
  resolveGlobeCdnJsonShapePath,
  resolveGlobeCdnShapeStoragePath,
  resolveGlobeCdnShapeCanonicalPath,
  resolveGlobeCdnStateCountyPath,
  resolveGlobeCdnStateBoundaryJsonPath,
  isGlobeCdnStateBoundaryShapePath,
} from './shape-routes.js';
import {
  resolveGlobeCdnJsonVenueH3AtomPath,
  isGlobeCdnVenueH3AtomPath,
  resolveGlobeCdnVenueH3AtomPath,
} from './venue-atom-routes.js';
import { resolveGlobeLogicalCanonicalPath } from './logical-routes.js';
import { isGlobeLogicalBrowsePath } from './logical-routes.js';

export const GLOBE_CDN_VIEW_SHAPE_PATH = '/_view/shape.html';

export {
  GLOBE_CDN_COUNTY_FIPS_RE,
  GLOBE_CDN_SHAPE_ROUTES,
  GLOBE_CDN_STATE_COUNTY_FIPS_RE,
  GLOBE_CDN_ZIP_CODE_RE,
  resolveGlobeCdnJsonShapePath,
  resolveGlobeCdnShapeStoragePath,
  resolveGlobeCdnStateCountyPath,
  resolveGlobeCdnStateBoundaryJsonPath,
  isGlobeCdnStateBoundaryShapePath,
};

export function isGlobeCdnCountyShapePath(pathname: string): boolean {
  return isGlobeCdnShapeRouteKind(pathname, 'county');
}

export function isGlobeCdnZipDataPath(pathname: string): boolean {
  return isGlobeCdnShapeRouteKind(pathname, 'zip');
}

export function isGlobeCdnShapePath(pathname: string): boolean {
  return isGlobeCdnSingleShapePath(pathname);
}

export function resolveGlobeCdnShapeSrc(options: {
  pathname: string;
  srcParam: string | null;
}): string | null {
  const toStorage = (shapePath: string): string => resolveGlobeCdnShapeStoragePath(shapePath);

  const fromQuery = options.srcParam?.trim();
  if (fromQuery) {
    const normalized = normalizeGlobeCdnPathname(fromQuery);
    const stateCounty = resolveGlobeCdnStateCountyPath(normalized);
    if (stateCounty) return toStorage(stateCounty);
    const canonical = resolveGlobeCdnShapeCanonicalPath(normalized);
    if (canonical) return toStorage(canonical);
    return normalized.startsWith('/') ? normalized : null;
  }

  const path = normalizeGlobeCdnPathname(options.pathname);
  if (path === GLOBE_CDN_VIEW_SHAPE_PATH) return null;
  const stateCountyPath = resolveGlobeCdnStateCountyPath(path);
  if (stateCountyPath) return toStorage(stateCountyPath);

  const jsonVenueH3 = resolveGlobeCdnJsonVenueH3AtomPath(path);
  if (jsonVenueH3) return jsonVenueH3;

  const jsonShapePath = resolveGlobeCdnJsonShapePath(path);
  if (jsonShapePath) return jsonShapePath;

  const venueH3 = resolveGlobeCdnVenueH3AtomPath(path);
  if (venueH3) return venueH3;

  const canonical = resolveGlobeCdnShapeCanonicalPath(path);
  return canonical ? toStorage(canonical) : null;
}

export function prefersHtmlResponse(acceptHeader: string | null, pathname = '/'): boolean {
  if (pathname.endsWith('.json')) return false;

  const accept = acceptHeader ?? '';
  if (accept.includes('application/json') && !accept.includes('text/html')) {
    return false;
  }
  if (accept.includes('text/html')) return true;
  if (
    (!accept || accept.includes('*/*')) &&
    (isGlobeCdnBrowsePath(pathname) ||
      isGlobeCdnSingleShapePath(pathname) ||
      isGlobeCdnVenueH3AtomPath(pathname))
  ) {
    return true;
  }
  return false;
}

export type GlobeCdnMiddlewareRewrite =
  | { kind: 'view'; canonicalShapePath: string }
  | { kind: 'json'; canonicalShapePath: string }
  | { kind: 'path'; targetPath: string }
  | { kind: 'redirect'; targetPath: string };

const GLOBE_CDN_DEPRECATED_CITIES_INDEX_RE =
  /^\/(?:us\/state|ca\/(?:province|territory))\/[a-z]{2}\/cities-index$/;

export function resolveGlobeCdnMiddlewareRewrite(options: {
  pathname: string;
  routes: Pick<GlobeCdnEdgeRoutes, 'legacy'>;
  prefersHtml: boolean;
  legacy?: GlobeCdnEdgeRoutes['legacy'];
}): GlobeCdnMiddlewareRewrite | null {
  const legacy = options.legacy ?? GLOBE_CDN_LEGACY_REWRITES;
  const requestPath = normalizeGlobeCdnPathname(options.pathname);

  if (options.prefersHtml && GLOBE_CDN_DEPRECATED_CITIES_INDEX_RE.test(requestPath)) {
    const cityCatalog = requestPath.replace(/\/cities-index$/, '/city');
    const targetPath = resolveGlobeLogicalCanonicalPath(cityCatalog) ?? cityCatalog;
    return { kind: 'redirect', targetPath };
  }

  let path = requestPath;

  const logicalCanonical = resolveGlobeLogicalCanonicalPath(path);
  if (
    options.prefersHtml &&
    logicalCanonical &&
    logicalCanonical !== path
  ) {
    return { kind: 'redirect', targetPath: logicalCanonical };
  }

  const shortAlias = resolveGlobeCdnShortAliasPath(path);
  if (shortAlias) path = shortAlias;

  const jsonVenueH3Path = resolveGlobeCdnJsonVenueH3AtomPath(path);
  if (jsonVenueH3Path) path = jsonVenueH3Path;

  const jsonShapePath = resolveGlobeCdnJsonShapePath(path);
  if (jsonShapePath) path = jsonShapePath;

  const stateCountyPath = resolveGlobeCdnStateCountyPath(path);
  if (stateCountyPath) path = stateCountyPath;

  const legacyTarget = matchPatternRewrite(path, legacy);
  const canonical = legacyTarget ?? path;

  const venueH3Path = resolveGlobeCdnVenueH3AtomPath(canonical);
  if (venueH3Path) {
    if (options.prefersHtml) {
      return { kind: 'view', canonicalShapePath: venueH3Path };
    }
    return { kind: 'json', canonicalShapePath: venueH3Path };
  }

  if (isGlobeCdnSingleShapePath(canonical)) {
    const publicCanonical = resolveGlobeLogicalCanonicalPath(canonical) ?? canonical;
    if (options.prefersHtml && publicCanonical !== canonical) {
      return { kind: 'redirect', targetPath: publicCanonical };
    }
    if (options.prefersHtml) {
      return { kind: 'view', canonicalShapePath: publicCanonical };
    }
    return { kind: 'json', canonicalShapePath: publicCanonical };
  }

  const publicPath = normalizeGlobeCdnPathname(options.pathname);
  const indexTarget = resolveGlobeCdnIndexPath(path);
  if (indexTarget && indexTarget !== publicPath) {
    const logicalBrowse = resolveGlobeLogicalCanonicalPath(publicPath);
    const jsonCanonical =
      logicalBrowse && isGlobeLogicalBrowsePath(publicPath)
        ? `${logicalBrowse}/index.json`
        : indexTarget;
    if (options.prefersHtml && isGlobeCdnBrowsePath(publicPath)) {
      return { kind: 'view', canonicalShapePath: publicPath };
    }
    return { kind: 'json', canonicalShapePath: jsonCanonical };
  }

  if (
    options.prefersHtml &&
    isGlobeCdnBrowsePath(normalizeGlobeCdnPathname(options.pathname))
  ) {
    return {
      kind: 'view',
      canonicalShapePath: normalizeGlobeCdnPathname(options.pathname),
    };
  }

  if (jsonShapePath && jsonShapePath !== normalizeGlobeCdnPathname(options.pathname)) {
    return { kind: 'path', targetPath: jsonShapePath };
  }

  if (legacyTarget && legacyTarget !== path) {
    return { kind: 'path', targetPath: legacyTarget };
  }

  return null;
}

export function globeCdnViewUrl(baseUrl: string, canonicalShapePath: string): URL {
  const url = new URL(GLOBE_CDN_VIEW_SHAPE_PATH, baseUrl);
  url.searchParams.set('src', canonicalShapePath);
  return url;
}
