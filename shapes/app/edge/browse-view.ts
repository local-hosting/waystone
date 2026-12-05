/**
 * Globe CDN browse paths and content negotiation for index/catalog JSON.
 */

import { isGlobeLogicalBrowsePath } from './logical-routes.js';
import {
  WAYSTONE_SHAPES_CATALOG_INDEX_PATHS,
  isShapesCdnH3TierCatalogPath,
  isShapesCdnGeohashTierCatalogPath,
  isShapesCdnLegacyCaCityProvinceCatalogPath,
  isShapesCdnStateCatalogPath,
  isShapesCdnLegacyCityStateCatalogPath,
  isShapesCdnStateCitiesCatalogPath,
  isShapesCdnStateCountyCatalogPath,
  isShapesCdnStateZipCatalogPath,
  isShapesCdnVenueTypeCatalogPath,
  normalizeShapesCdnPathname,
  resolveLegacyCountryScopedPath,
  resolveLegacyGeohashPath,
  resolveLegacyCellPath,
  WAYSTONE_SHAPES_LEGACY_GEOHASH_TIER_CATALOG_RE,
  WAYSTONE_SHAPES_LEGACY_CELL_TIER_CATALOG_RE,
  resolveShapesCdnIndexPath,
} from './edge-routes.js';

export const WAYSTONE_SHAPES_VIEW_BROWSE_PATH = '/_view/browse.html';

/** Index and catalog paths that should render as HTML link pages in a browser. */
export function isShapesCdnBrowsePath(pathname: string): boolean {
  const normalized = normalizeShapesCdnPathname(pathname);
  const scoped =
    resolveLegacyGeohashPath(normalized) ??
    resolveLegacyCellPath(normalized) ??
    resolveLegacyCountryScopedPath(normalized) ??
    normalized;
  if (normalized.endsWith('.json')) return false;
  if (normalized === '/_view/browse.html') return false;
  if (normalized === '/') return true;
  if (isGlobeLogicalBrowsePath(normalized)) return true;
  if (WAYSTONE_SHAPES_CATALOG_INDEX_PATHS.has(scoped)) return true;
  if (isShapesCdnStateCatalogPath(scoped)) return true;
  if (isShapesCdnStateCitiesCatalogPath(scoped)) return true;
  if (isShapesCdnStateCountyCatalogPath(scoped)) return true;
  if (isShapesCdnStateZipCatalogPath(scoped)) return true;
  if (isShapesCdnLegacyCityStateCatalogPath(normalized)) return true;
  if (isShapesCdnLegacyCaCityProvinceCatalogPath(normalized)) return true;
  if (isShapesCdnVenueTypeCatalogPath(scoped)) return true;
  if (isShapesCdnH3TierCatalogPath(scoped) || isShapesCdnGeohashTierCatalogPath(scoped)) return true;
  if (WAYSTONE_SHAPES_LEGACY_GEOHASH_TIER_CATALOG_RE.test(normalized)) return true;
  if (normalized === '/geohash') return true;
  if (WAYSTONE_SHAPES_LEGACY_CELL_TIER_CATALOG_RE.test(normalized)) return true;
  if (normalized === '/cell') return true;
  if (scoped.endsWith('/index')) return true;

  const segments = scoped.split('/').filter(Boolean);
  if (segments.length === 1 && !scoped.includes('.')) return true;

  return false;
}

export function resolveShapesCdnBrowseJsonPath(pathname: string): string {
  const normalized = normalizeShapesCdnPathname(pathname);
  const resolved = resolveShapesCdnIndexPath(normalized);
  if (resolved) return resolved;
  if (normalized.endsWith('.json')) return normalized;
  return `${normalized}/index.json`;
}

export function shapesCdnBrowseUrl(baseUrl: string, browsePath: string): URL {
  const url = new URL(browsePath, baseUrl);
  return url;
}
