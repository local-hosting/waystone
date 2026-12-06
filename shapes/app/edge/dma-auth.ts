/**
 * Globe CDN DMA path helpers — public geo (same as county/state/zip); no JWT gate.
 */

import {
  WAYSTONE_SHAPES_LEGACY_DMA_MARKET_SLUG_RE,
  WAYSTONE_SHAPES_LEGACY_MARKETS_DMA_PATH_RE,
  isShapesCdnLegacyCompatEnabled,
} from './legacy-compat.js';

const LEGACY_US_DMA_PREFIX = '/country/us/dma';
const CANONICAL_US_DMA_PREFIX = '/country/us/market/dma';

export const WAYSTONE_SHAPES_DMA_PATH_RE = /^\/country\/us\/market\/dma(\/|$)/;
export const WAYSTONE_SHAPES_DMA_MARKET_SLUG_RE = /^\/country\/us\/market\/dma\/(?!index$)([a-z0-9][a-z0-9-]*)$/;
export const WAYSTONE_SHAPES_LEGACY_DMA_PATH_RE = /^\/country\/us\/dma(\/|$)/;

export function normalizeShapesCdnAuthPathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const trimmed = pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  return trimmed || '/';
}

export function isShapesCdnDmaProtectedPath(
  pathname: string,
  env: Record<string, string | undefined> = typeof process !== 'undefined' ? process.env : {}
): boolean {
  const normalized = normalizeShapesCdnAuthPathname(pathname);
  if (normalized === `${CANONICAL_US_DMA_PREFIX}.json`) return true;
  if (WAYSTONE_SHAPES_DMA_PATH_RE.test(normalized)) return true;
  if (WAYSTONE_SHAPES_LEGACY_DMA_PATH_RE.test(normalized)) return true;
  if (isShapesCdnLegacyCompatEnabled(env)) {
    if (normalized === '/markets/dma.json') return true;
    return WAYSTONE_SHAPES_LEGACY_MARKETS_DMA_PATH_RE.test(normalized);
  }
  return false;
}

export function normalizeShapesCdnDmaSlug(slug: string): string {
  if (typeof slug !== 'string') {
    throw new TypeError(`Expected string slug, got ${typeof slug}`);
  }
  return slug.trim().toLowerCase();
}

/** Slug for `/country/us/market/dma/{slug}`; null for catalog/index paths. */
export function extractShapesCdnDmaMarketSlug(pathname: string): string | null {
  for (const prefix of [CANONICAL_US_DMA_PREFIX, LEGACY_US_DMA_PREFIX, '/markets/dma']) {
    if (pathname === prefix) return null;
    if (pathname.startsWith(`${prefix}/`)) {
      const slug = pathname.slice(prefix.length + 1).replace(/\.json$/, '');
      if (slug && slug !== 'index' && slug !== 'regions' && slug !== 'r2') return slug;
    }
  }
  return null;
}

/** DMA auth gate disabled — all DMA paths are public on the shapes CDN. */
export function isShapesCdnDmaAuthEnforced(
  _env: Record<string, string | undefined> = {}
): boolean {
  return false;
}

export const WAYSTONE_SHAPES_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
  'Access-Control-Max-Age': '86400',
};

/** Browser CORS preflight — must succeed before Authorization-bearing GET. */
export function shapesCdnPreflightResponse(): Response {
  return new Response(null, {
    status: 204,
    headers: WAYSTONE_SHAPES_CORS_HEADERS,
  });
}
