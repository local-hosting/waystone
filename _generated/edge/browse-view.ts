/**
 * Globe CDN browse paths and content negotiation for index/catalog JSON.
 */

import {
  GLOBE_CDN_CATALOG_INDEX_PATHS,
  isGlobeCdnStateCatalogPath,
  isGlobeCdnLegacyCityStateCatalogPath,
  isGlobeCdnStateCitiesCatalogPath,
  isGlobeCdnVenueTypeCatalogPath,
  normalizeGlobeCdnPathname,
  resolveGlobeCdnIndexPath,
} from './edge-routes.js';

export const GLOBE_CDN_VIEW_BROWSE_PATH = '/_view/browse.html';

/** Index and catalog paths that should render as HTML link pages in a browser. */
export function isGlobeCdnBrowsePath(pathname: string): boolean {
  const normalized = normalizeGlobeCdnPathname(pathname);
  if (normalized.endsWith('.json')) return false;
  if (normalized === '/_view/browse.html') return false;
  if (normalized === '/') return true;
  if (GLOBE_CDN_CATALOG_INDEX_PATHS.has(normalized)) return true;
  if (isGlobeCdnStateCatalogPath(normalized)) return true;
  if (isGlobeCdnStateCitiesCatalogPath(normalized)) return true;
  if (isGlobeCdnLegacyCityStateCatalogPath(normalized)) return true;
  if (isGlobeCdnVenueTypeCatalogPath(normalized)) return true;
  if (normalized.endsWith('/index')) return true;

  const segments = normalized.split('/').filter(Boolean);
  if (segments.length === 1 && !normalized.includes('.')) return true;

  return false;
}

export function resolveGlobeCdnBrowseJsonPath(pathname: string): string {
  const normalized = normalizeGlobeCdnPathname(pathname);
  const resolved = resolveGlobeCdnIndexPath(normalized);
  if (resolved) return resolved;
  if (normalized.endsWith('.json')) return normalized;
  return `${normalized}/index.json`;
}

export function globeCdnBrowseUrl(baseUrl: string, browsePath: string): URL {
  const url = new URL(browsePath, baseUrl);
  return url;
}
