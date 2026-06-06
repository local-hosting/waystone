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
} from './edge-routes.js';
import {
  GLOBE_CDN_COUNTIES_ALL_PATH,
  GLOBE_CDN_COUNTY_FIPS_RE,
  GLOBE_CDN_SHAPE_ROUTES,
  GLOBE_CDN_STATE_COUNTY_FIPS_RE,
  GLOBE_CDN_ZIP_CODE_RE,
  isGlobeCdnCountiesAllPath,
  isGlobeCdnShapeRouteKind,
  isGlobeCdnSingleShapePath,
  resolveGlobeCdnJsonShapePath,
  resolveGlobeCdnShapeCanonicalPath,
  resolveGlobeCdnStateCountyPath,
} from './shape-routes.js';
import {
  resolveGlobeCdnJsonVenueH3AtomPath,
  isGlobeCdnVenueH3AtomPath,
  resolveGlobeCdnVenueH3AtomPath,
} from './venue-atom-routes.js';

export const GLOBE_CDN_VIEW_SHAPE_PATH = '/_view/shape.html';
/** Bulk county FeatureCollection (JSON API — not a map preview target). */
export const GLOBE_CDN_COUNTIES_ALL_PATH_EXPORT = GLOBE_CDN_COUNTIES_ALL_PATH;
/** @deprecated Use GLOBE_CDN_COUNTIES_ALL_PATH */
export const GLOBE_CDN_COUNTIES_SHAPE_PATH = GLOBE_CDN_COUNTIES_ALL_PATH;

export {
  GLOBE_CDN_COUNTIES_ALL_PATH,
  GLOBE_CDN_COUNTY_FIPS_RE,
  GLOBE_CDN_SHAPE_ROUTES,
  GLOBE_CDN_STATE_COUNTY_FIPS_RE,
  GLOBE_CDN_ZIP_CODE_RE,
  isGlobeCdnCountiesAllPath,
  resolveGlobeCdnJsonShapePath,
  resolveGlobeCdnStateCountyPath,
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
  const fromQuery = options.srcParam?.trim();
  if (fromQuery) {
    const normalized = normalizeGlobeCdnPathname(fromQuery);
    if (isGlobeCdnCountiesAllPath(normalized)) return null;
    const stateCounty = resolveGlobeCdnStateCountyPath(normalized);
    if (stateCounty) return stateCounty;
    return resolveGlobeCdnShapeCanonicalPath(normalized) ?? (normalized.startsWith('/') ? normalized : null);
  }

  const path = normalizeGlobeCdnPathname(options.pathname);
  if (path === GLOBE_CDN_VIEW_SHAPE_PATH) return null;
  if (isGlobeCdnCountiesAllPath(path)) return null;

  const stateCountyPath = resolveGlobeCdnStateCountyPath(path);
  if (stateCountyPath) return stateCountyPath;

  const jsonVenueH3 = resolveGlobeCdnJsonVenueH3AtomPath(path);
  if (jsonVenueH3) return jsonVenueH3;

  const jsonShapePath = resolveGlobeCdnJsonShapePath(path);
  if (jsonShapePath) return jsonShapePath;

  const venueH3 = resolveGlobeCdnVenueH3AtomPath(path);
  if (venueH3) return venueH3;

  return resolveGlobeCdnShapeCanonicalPath(path);
}

export function prefersHtmlResponse(acceptHeader: string | null, format: string | null, pathname = '/'): boolean {
  if (pathname.endsWith('.json')) return false;
  if (format === 'json') return false;
  if (format === 'map') return true;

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

export function resolveGlobeCdnMiddlewareRewrite(options: {
  pathname: string;
  routes: Pick<GlobeCdnEdgeRoutes, 'legacy'>;
  prefersHtml: boolean;
  legacy?: GlobeCdnEdgeRoutes['legacy'];
}): GlobeCdnMiddlewareRewrite | null {
  const legacy = options.legacy ?? GLOBE_CDN_LEGACY_REWRITES;
  let path = normalizeGlobeCdnPathname(options.pathname);

  if (options.prefersHtml && isGlobeCdnCountiesAllPath(path)) {
    return { kind: 'redirect', targetPath: '/us/states/index' };
  }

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
    if (options.prefersHtml) {
      return { kind: 'view', canonicalShapePath: canonical };
    }
    return { kind: 'json', canonicalShapePath: canonical };
  }

  const indexTarget = resolveGlobeCdnIndexPath(path);
  if (indexTarget && indexTarget !== options.pathname) {
    return { kind: 'path', targetPath: indexTarget };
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
