/**
 * Globe CDN DMA path helpers — public geo (same as county/state/zip); no JWT gate.
 */

import {
  FW_SHAPES_LEGACY_DMA_MARKET_SLUG_RE,
  FW_SHAPES_LEGACY_MARKETS_DMA_PATH_RE,
  isShapesCdnLegacyCompatEnabled,
} from './legacy-compat.js';

export const FW_SHAPES_DMA_PATH_RE = /^\/country\/us\/dma(\/|$)/;
export const FW_SHAPES_DMA_MARKET_SLUG_RE = /^\/country\/us\/dma\/(?!index$)([a-z0-9][a-z0-9-]*)$/;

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
  if (normalized === '/country/us/dma.json') return true;
  if (FW_SHAPES_DMA_PATH_RE.test(normalized)) return true;
  if (isShapesCdnLegacyCompatEnabled(env)) {
    if (normalized === '/markets/dma.json') return true;
    return FW_SHAPES_LEGACY_MARKETS_DMA_PATH_RE.test(normalized);
  }
  return false;
}

export function normalizeShapesCdnDmaSlug(slug: string): string {
  if (typeof slug !== 'string') {
    throw new TypeError(`Expected string slug, got ${typeof slug}`);
  }
  return slug.trim().toLowerCase();
}

/** Slug for `/country/us/dma/{slug}`; null for catalog/index paths. */
export function extractShapesCdnDmaMarketSlug(pathname: string): string | null {
  const normalized = normalizeShapesCdnAuthPathname(pathname);
  const withoutJson = normalized.endsWith('.json')
    ? normalized.slice(0, -'.json'.length)
    : normalized;
  const match = FW_SHAPES_DMA_MARKET_SLUG_RE.exec(withoutJson);
  if (match?.[1]) return normalizeShapesCdnDmaSlug(match[1]);
  if (isShapesCdnLegacyCompatEnabled()) {
    const legacyMatch = FW_SHAPES_LEGACY_DMA_MARKET_SLUG_RE.exec(withoutJson);
    if (legacyMatch?.[1]) return normalizeShapesCdnDmaSlug(legacyMatch[1]);
  }
  return null;
}

/** DMA auth gate disabled — all DMA paths are public on the shapes CDN. */
export function isShapesCdnDmaAuthEnforced(
  _env: Record<string, string | undefined> = {}
): boolean {
  return false;
}

export const FW_SHAPES_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
  'Access-Control-Max-Age': '86400',
};

/** Browser CORS preflight — must succeed before Authorization-bearing GET. */
export function shapesCdnPreflightResponse(): Response {
  return new Response(null, {
    status: 204,
    headers: FW_SHAPES_CORS_HEADERS,
  });
}
