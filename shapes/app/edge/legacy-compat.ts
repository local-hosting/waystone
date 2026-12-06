/**
 * @legacy-compat — backwards-compatible CDN paths for pre-country-prefix shapes.example clients.
 * Disable with `WAYSTONE_SHAPES_LEGACY_COMPAT=0` (default: enabled).
 * Removal checklist: docs/legacy-compat-removal.md
 */

import { normalizeShapesCdnPathname } from './edge-routes.js';

/** Env var — set to `0` / `false` / `no` to drop legacy rewrites and dist assets. */
export const WAYSTONE_SHAPES_LEGACY_COMPAT_ENV = 'WAYSTONE_SHAPES_LEGACY_COMPAT';

/** Grep tag for all removable legacy-compat code. */
export const WAYSTONE_SHAPES_LEGACY_COMPAT_TAG = '@legacy-compat';

export function isShapesCdnLegacyCompatEnabled(
  env: Record<string, string | undefined> = typeof process !== 'undefined' ? process.env : {}
): boolean {
  const raw = env[WAYSTONE_SHAPES_LEGACY_COMPAT_ENV]?.trim().toLowerCase();
  if (raw === '0' || raw === 'false' || raw === 'no') return false;
  return true;
}

/** @legacy-compat — `/markets/dma/**` tree on live shapes.example. */
export const WAYSTONE_SHAPES_LEGACY_MARKETS_DMA_PATH_RE = /^\/markets\/dma(\/|$)/;

/** @legacy-compat — flat `/country/us/dma/**` predates scheme-aware market URLs. */
export const WAYSTONE_SHAPES_LEGACY_US_DMA_PATH_RE = /^\/country\/us\/dma(\/|$)/;

/** @legacy-compat — slug for `/markets/dma/{slug}` (not catalog subpaths). */
export const WAYSTONE_SHAPES_LEGACY_DMA_MARKET_SLUG_RE =
  /^\/markets\/dma\/(?!index$|regions$|r2$)([a-z0-9][a-z0-9-]*)$/;

/** @legacy-compat */
export const WAYSTONE_SHAPES_LEGACY_COMPAT_CATALOG_JSON_ALIASES: Readonly<Record<string, string>> = {
  '/markets/dma.json': '/country/us/market/dma/index.json',
  '/cell.json': '/h3/index.json',
};

/** @legacy-compat — extensionless browse roots that ship `index.json`. */
export const WAYSTONE_SHAPES_LEGACY_COMPAT_CATALOG_INDEX_PATHS = new Set([
  '/markets',
  '/markets/dma',
  '/cell/layers',
]);

/** DMA cluster catalogs under canonical tree (also reachable via `/markets/dma/…`). */
export const WAYSTONE_SHAPES_DMA_SUBCATALOG_PATH_RE = /^\/country\/us\/market\/dma\/(regions|r2)$/;

export function isShapesCdnDmaSubcatalogPath(pathname: string): boolean {
  return WAYSTONE_SHAPES_DMA_SUBCATALOG_PATH_RE.test(pathname);
}

/**
 * @legacy-compat — `/markets/dma/**` → `/country/us/market/dma/**`.
 */
export function resolveLegacyUsDmaPath(pathname: string): string | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  if (!WAYSTONE_SHAPES_LEGACY_US_DMA_PATH_RE.test(normalized)) return null;
  return normalized.replace(/^\/country\/us\/dma/, '/country/us/market/dma');
}

/**
 * @legacy-compat — `/markets/dma/**` → `/country/us/market/dma/**`.
 */
export function resolveLegacyMarketsDmaPath(pathname: string): string | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  if (!WAYSTONE_SHAPES_LEGACY_MARKETS_DMA_PATH_RE.test(normalized)) return null;
  return normalized.replace(/^\/markets\/dma/, '/country/us/market/dma');
}

/**
 * @legacy-compat — do not map `/cell/layers/**` to `/h3/layers/**` (separate on-disk catalog).
 */
export function isLegacyCellLayersDistPath(pathname: string): boolean {
  const normalized = normalizeShapesCdnPathname(pathname);
  return normalized === '/cell/layers' || normalized.startsWith('/cell/layers/');
}
