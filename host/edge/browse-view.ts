/**
 * Globe CDN browse paths and content negotiation for index/catalog JSON.
 */

import { isGlobeLogicalBrowsePath } from './logical-routes.js';
import {
  FW_SHAPES_CATALOG_INDEX_PATHS,
  isShapesCdnCellTierCatalogPath,
  isShapesCdnLegacyCaCityProvinceCatalogPath,
  isShapesCdnStateCatalogPath,
  isShapesCdnLegacyCityStateCatalogPath,
  isShapesCdnStateCitiesCatalogPath,
  isShapesCdnStateCountyCatalogPath,
  isShapesCdnStateZipCatalogPath,
  isShapesCdnVenueTypeCatalogPath,
  normalizeShapesCdnPathname,
  resolveShapesCdnIndexPath,
} from './edge-routes.js';

export const FW_SHAPES_VIEW_BROWSE_PATH = '/_view/browse.html';

/** Index and catalog paths that should render as HTML link pages in a browser. */
export function isShapesCdnBrowsePath(pathname: string): boolean {
  const normalized = normalizeShapesCdnPathname(pathname);
  if (normalized.endsWith('.json')) return false;
  if (normalized === '/_view/browse.html') return false;
  if (normalized === '/') return true;
  if (isGlobeLogicalBrowsePath(normalized)) return true;
  if (FW_SHAPES_CATALOG_INDEX_PATHS.has(normalized)) return true;
  if (isShapesCdnStateCatalogPath(normalized)) return true;
  if (isShapesCdnStateCitiesCatalogPath(normalized)) return true;
  if (isShapesCdnStateCountyCatalogPath(normalized)) return true;
  if (isShapesCdnStateZipCatalogPath(normalized)) return true;
  if (isShapesCdnLegacyCityStateCatalogPath(normalized)) return true;
  if (isShapesCdnLegacyCaCityProvinceCatalogPath(normalized)) return true;
  if (isShapesCdnVenueTypeCatalogPath(normalized)) return true;
  if (isShapesCdnCellTierCatalogPath(normalized)) return true;
  if (normalized.endsWith('/index')) return true;

  const segments = normalized.split('/').filter(Boolean);
  if (segments.length === 1 && !normalized.includes('.')) return true;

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
