/**
 * Globe CDN browse paths and content negotiation for index/catalog JSON.
 */

import {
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
  if (normalized === '/aliases') return true;
  if (normalized === '/us/counties') return true;
  if (normalized === '/us/counties/all') return true;
  if (normalized.endsWith('/index')) return true;

  const segments = normalized.split('/').filter(Boolean);
  if (segments.length === 1 && !normalized.includes('.')) return true;

  return false;
}

export function resolveGlobeCdnBrowseJsonPath(pathname: string): string {
  const normalized = normalizeGlobeCdnPathname(pathname);
  return resolveGlobeCdnIndexPath(normalized) ?? `${normalized}.json`;
}

export function globeCdnBrowseUrl(baseUrl: string, browsePath: string): URL {
  const url = new URL(GLOBE_CDN_VIEW_BROWSE_PATH, baseUrl);
  url.searchParams.set('src', normalizeGlobeCdnPathname(browsePath));
  return url;
}
