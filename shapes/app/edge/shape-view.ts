/**
 * Globe CDN shape paths and content negotiation helpers.
 */

import type { ShapesCdnEdgeRoutes } from './edge-routes.js';
import { isShapesCdnBrowsePath } from './browse-view.js';
import {
  WAYSTONE_SHAPES_LEGACY_REWRITES,
  resolveLegacyGeohashPath,
  resolveLegacyCellPath,
  matchPatternRewrite,
  normalizeShapesCdnPathname,
  resolveShapesCdnIndexPath,
  resolveShapesCdnShortAliasPath,
} from './edge-routes.js';
import {
  WAYSTONE_SHAPES_COUNTY_FIPS_RE,
  WAYSTONE_SHAPES_SHAPE_ROUTES,
  WAYSTONE_SHAPES_STATE_COUNTY_FIPS_RE,
  WAYSTONE_SHAPES_ZIP_CODE_RE,
  isShapesCdnShapeRouteKind,
  isShapesCdnSingleShapePath,
  resolveShapesCdnJsonShapePath,
  resolveShapesCdnShapeStoragePath,
  resolveShapesCdnShapeCanonicalPath,
  resolveShapesCdnTierCanonicalRedirectPath,
  resolveShapesCdnStateCountyPath,
  resolveShapesCdnStateBoundaryJsonPath,
  isShapesCdnStateBoundaryShapePath,
} from './shape-routes.js';
import {
  resolveShapesCdnJsonVenueH3AtomPath,
  isShapesCdnVenueH3AtomPath,
  resolveShapesCdnVenueH3AtomPath,
} from './venue-atom-routes.js';
import { resolveGlobeLogicalCanonicalPath } from './logical-routes.js';
import { isGlobeLogicalBrowsePath } from './logical-routes.js';

export const WAYSTONE_SHAPES_VIEW_SHAPE_PATH = '/_view/shape.html';

export {
  WAYSTONE_SHAPES_COUNTY_FIPS_RE,
  WAYSTONE_SHAPES_SHAPE_ROUTES,
  WAYSTONE_SHAPES_STATE_COUNTY_FIPS_RE,
  WAYSTONE_SHAPES_ZIP_CODE_RE,
  resolveShapesCdnJsonShapePath,
  resolveShapesCdnShapeStoragePath,
  resolveShapesCdnStateCountyPath,
  resolveShapesCdnStateBoundaryJsonPath,
  isShapesCdnStateBoundaryShapePath,
};

export function isShapesCdnCountyShapePath(pathname: string): boolean {
  return isShapesCdnShapeRouteKind(pathname, 'county');
}

export function isShapesCdnZipDataPath(pathname: string): boolean {
  return isShapesCdnShapeRouteKind(pathname, 'zip');
}

export function isShapesCdnShapePath(pathname: string): boolean {
  return isShapesCdnSingleShapePath(pathname);
}

export function resolveShapesCdnShapeSrc(options: {
  pathname: string;
  srcParam: string | null;
}): string | null {
  const toStorage = (shapePath: string): string => resolveShapesCdnShapeStoragePath(shapePath);

  const fromQuery = options.srcParam?.trim();
  if (fromQuery) {
    const normalized = normalizeShapesCdnPathname(fromQuery);
    const stateCounty = resolveShapesCdnStateCountyPath(normalized);
    if (stateCounty) return toStorage(stateCounty);
    const canonical = resolveShapesCdnShapeCanonicalPath(normalized);
    if (canonical) return toStorage(canonical);
    return normalized.startsWith('/') ? normalized : null;
  }

  const path = normalizeShapesCdnPathname(options.pathname);
  if (path === WAYSTONE_SHAPES_VIEW_SHAPE_PATH) return null;
  const stateCountyPath = resolveShapesCdnStateCountyPath(path);
  if (stateCountyPath) return toStorage(stateCountyPath);

  const jsonVenueH3 = resolveShapesCdnJsonVenueH3AtomPath(path);
  if (jsonVenueH3) return jsonVenueH3;

  const jsonShapePath = resolveShapesCdnJsonShapePath(path);
  if (jsonShapePath) return jsonShapePath;

  const venueH3 = resolveShapesCdnVenueH3AtomPath(path);
  if (venueH3) return venueH3;

  const canonical = resolveShapesCdnShapeCanonicalPath(path);
  return canonical ? toStorage(canonical) : null;
}

export function prefersHtmlResponse(acceptHeader: string | null, pathname = '/'): boolean {
  if (pathname.endsWith('.json')) return false;

  // Extensionless browse and shape URLs are HTML preview pages — JSON requires a .json suffix.
  if (
    isShapesCdnBrowsePath(pathname) ||
    isShapesCdnSingleShapePath(pathname) ||
    isShapesCdnVenueH3AtomPath(pathname)
  ) {
    return true;
  }

  const accept = acceptHeader ?? '';
  if (accept.includes('text/html')) return true;
  return false;
}

export type ShapesCdnMiddlewareRewrite =
  | { kind: 'view'; canonicalShapePath: string }
  | { kind: 'json'; canonicalShapePath: string }
  | { kind: 'path'; targetPath: string }
  | { kind: 'redirect'; targetPath: string };

const WAYSTONE_SHAPES_DEPRECATED_CITIES_INDEX_RE =
  /^\/(?:us\/state|ca\/(?:province|territory))\/[a-z]{2}\/cities-index$/;

export function resolveShapesCdnMiddlewareRewrite(options: {
  pathname: string;
  routes: Pick<ShapesCdnEdgeRoutes, 'legacy'>;
  prefersHtml: boolean;
  legacy?: ShapesCdnEdgeRoutes['legacy'];
}): ShapesCdnMiddlewareRewrite | null {
  const legacy = options.legacy ?? WAYSTONE_SHAPES_LEGACY_REWRITES;
  const requestPath = normalizeShapesCdnPathname(options.pathname);

  if (options.prefersHtml && WAYSTONE_SHAPES_DEPRECATED_CITIES_INDEX_RE.test(requestPath)) {
    const cityCatalog = requestPath.replace(/\/cities-index$/, '/city');
    const targetPath = resolveGlobeLogicalCanonicalPath(cityCatalog) ?? cityCatalog;
    return { kind: 'redirect', targetPath };
  }

  const legacyCellTarget = resolveLegacyCellPath(requestPath);
  if (
    options.prefersHtml &&
    legacyCellTarget &&
    legacyCellTarget !== requestPath
  ) {
    return { kind: 'redirect', targetPath: legacyCellTarget };
  }

  const legacyGeohashTarget = resolveLegacyGeohashPath(requestPath);
  if (
    options.prefersHtml &&
    legacyGeohashTarget &&
    legacyGeohashTarget !== requestPath
  ) {
    return { kind: 'redirect', targetPath: legacyGeohashTarget };
  }


  const tierCanonicalTarget = resolveShapesCdnTierCanonicalRedirectPath(requestPath);
  if (tierCanonicalTarget && tierCanonicalTarget !== requestPath) {
    return { kind: 'redirect', targetPath: tierCanonicalTarget };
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

  const shortAlias = resolveShapesCdnShortAliasPath(path);
  if (shortAlias) path = shortAlias;

  const jsonVenueH3Path = resolveShapesCdnJsonVenueH3AtomPath(path);
  if (jsonVenueH3Path) path = jsonVenueH3Path;

  const jsonShapePath = resolveShapesCdnJsonShapePath(path);
  if (jsonShapePath) path = jsonShapePath;

  const stateCountyPath = resolveShapesCdnStateCountyPath(path);
  if (stateCountyPath) path = stateCountyPath;

  const legacyTarget = matchPatternRewrite(path, legacy);
  const canonical = legacyTarget ?? path;

  const venueH3Path = resolveShapesCdnVenueH3AtomPath(canonical);
  if (venueH3Path) {
    if (options.prefersHtml) {
      return { kind: 'view', canonicalShapePath: venueH3Path };
    }
    return { kind: 'json', canonicalShapePath: venueH3Path };
  }

  if (isShapesCdnSingleShapePath(canonical)) {
    const publicCanonical = resolveGlobeLogicalCanonicalPath(canonical) ?? canonical;
    if (options.prefersHtml && publicCanonical !== canonical) {
      return { kind: 'redirect', targetPath: publicCanonical };
    }
    if (options.prefersHtml) {
      return { kind: 'view', canonicalShapePath: publicCanonical };
    }
    return { kind: 'json', canonicalShapePath: publicCanonical };
  }

  const publicPath = normalizeShapesCdnPathname(options.pathname);
  const indexTarget = resolveShapesCdnIndexPath(path);
  if (indexTarget && indexTarget !== publicPath) {
    const logicalBrowse = resolveGlobeLogicalCanonicalPath(publicPath);
    const jsonCanonical =
      logicalBrowse && isGlobeLogicalBrowsePath(publicPath)
        ? `${logicalBrowse}/index.json`
        : indexTarget;
    if (options.prefersHtml && isShapesCdnBrowsePath(publicPath)) {
      return { kind: 'view', canonicalShapePath: publicPath };
    }
    return { kind: 'json', canonicalShapePath: jsonCanonical };
  }

  if (
    options.prefersHtml &&
    isShapesCdnBrowsePath(normalizeShapesCdnPathname(options.pathname))
  ) {
    return {
      kind: 'view',
      canonicalShapePath: normalizeShapesCdnPathname(options.pathname),
    };
  }

  if (jsonShapePath && jsonShapePath !== normalizeShapesCdnPathname(options.pathname)) {
    return { kind: 'path', targetPath: jsonShapePath };
  }

  if (legacyTarget && legacyTarget !== path) {
    return { kind: 'path', targetPath: legacyTarget };
  }

  return null;
}

export function shapesCdnViewUrl(baseUrl: string, canonicalShapePath: string): URL {
  const url = new URL(WAYSTONE_SHAPES_VIEW_SHAPE_PATH, baseUrl);
  url.searchParams.set('src', canonicalShapePath);
  return url;
}
