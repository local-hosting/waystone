/**
 * Unified H3 cell layer bundles — `/h3/{cellId}.json?layers=county,dma` (client-side filter).
 */

import type {
  CellLayerBundleV1,
  CellLayerCatalogV1,
  CellLayerId,
} from '../types/cell-layers.js';
import { globeH3BundleUrl, globeH3LayerCatalogUrl } from '../paths.js';
import { resolveShapesCdnBaseUrl } from '../core/config.js';
import {
  clearPublishedCellLayerIdsCache,
  fetchShapesCdnJson,
  syncPublishedCellLayerIds,
  type ShapesCdnFetchOptions,
} from '../core/fetch.js';
import { resolveShapesCdnUrl } from '../paths.js';
import { resolvePublishedCellLayerId } from './cell-catalog-alias.js';
import {
  compactH3CellId,
  expandH3CellId,
  prioritizeH3CellsForViewport,
  prioritizeH3CellsNearCenter,
  type CellLayerViewport,
  type ViewportBounds,
  h3GetResolution,
  h3ToPolygon,
} from '@local-hosting/waystone/h3';
import {
  h3CellIdsForViewportLoad,
  loadFeatureCollectionShardsForH3Cells,
} from '@local-hosting/waystone/ui/geojson-loader';
import { countyH3ResolutionForZoom, COUNTY_H3_MAX_CELLS } from './county-h3-clusters.js';

export type { CellLayerBundleV1, CellLayerId };

export type CellLayerBundleRequestDetail = {
  cellId: string;
  url: string;
  layer?: CellLayerId;
  cached?: boolean;
  inflight?: boolean;
};

export type CellLayerBundleRequestHook = (detail: CellLayerBundleRequestDetail) => void;

const cellLayerBundleRequestHooks = new Set<CellLayerBundleRequestHook>();

/** Host apps can observe H3 cell bundle CDN requests. */
export function registerCellLayerBundleRequestHook(hook: CellLayerBundleRequestHook): () => void {
  cellLayerBundleRequestHooks.add(hook);
  return () => cellLayerBundleRequestHooks.delete(hook);
}

function notifyCellLayerBundleRequest(detail: CellLayerBundleRequestDetail): void {
  for (const hook of cellLayerBundleRequestHooks) {
    try {
      hook(detail);
    } catch {
      /* host hook must not break loader */
    }
  }

  const globalHook = (globalThis as { __WAYSTONE_CELL_LAYER_REQUEST__?: CellLayerBundleRequestHook })
    .__WAYSTONE_CELL_LAYER_REQUEST__;
  if (globalHook) {
    try {
      globalHook(detail);
    } catch {
      /* host hook must not break loader */
    }
  }
}

export type CellLayerLoaderOptions = ShapesCdnFetchOptions & {
  getRequestInit?: () => RequestInit;
  onCellBundleRequest?: CellLayerBundleRequestHook;
};

/** Platform grid resolution — keep in sync with @waystonehq/waystone-shapes PLATFORM_H3_RESOLUTION. */
export const DMA_CELL_LAYER_RESOLUTION = 1;

/** Low-zoom hero DMA uses r0 when published on CDN. */
export const DMA_CELL_LAYER_HERO_RESOLUTION = 0;

/** DMA always uses {@link DMA_CELL_LAYER_RESOLUTION}; zoom does not step up resolution. */
export function dmaCellLayerResolutionForZoom(zoom: number): number {
  return zoom < 4 ? DMA_CELL_LAYER_HERO_RESOLUTION : DMA_CELL_LAYER_RESOLUTION;
}

/** DMA fixed r1; county uses zoom ladder (r3 @ z5–11, r4 @ z12+). */
export function cellLayerResolutionForZoom(zoom: number, layer: CellLayerId): number | null {
  if (layer === 'county') {
    return countyH3ResolutionForZoom(zoom);
  }
  return dmaCellLayerResolutionForZoom(zoom);
}

/** Per-viewport shard cap for county layers. */
export const CELL_LAYER_MAX_CELLS: Record<number, number> = {
  ...COUNTY_H3_MAX_CELLS,
};

/** DMA loads use coarse platform cells and allow more shards per viewport. */
export const DMA_CELL_LAYER_MAX_CELLS: Record<number, number> = {
  /** r0 global hero — few coarse cells cover CONUS at min zoom. */
  0: 16,
  /** r1 CONUS hero zoom intersects up to ~39 catalog cells on large viewports. */
  1: 40,
  2: 40,
  3: 32,
  4: 48,
};

type CellBundleCache = {
  cachedBundleByCellId: Map<string, CellLayerBundleV1>;
  inflightBundleByCellId: Map<string, Promise<CellLayerBundleV1 | null>>;
  missingBundleByCellId: Set<string>;
};

let cachedCellLayerCatalog: CellLayerCatalogV1 | null | undefined;

let cachedCellLayerCatalogIds: Set<string> | null | undefined;

function canonicalCellLayerCellId(cellId: string): string {
  return compactH3CellId(cellId.trim());
}

function cellIdsFromCatalog(catalog: CellLayerCatalogV1 | null | undefined): Set<string> | null {
  if (!catalog?.cellIds?.length) return null;
  return new Set(catalog.cellIds.map((id: string) => canonicalCellLayerCellId(id)).filter(Boolean));
}

export function filterViewportCellIdsForCatalog(
  catalog: CellLayerCatalogV1 | null | undefined,
  cellIds: readonly string[]
): string[] {
  return publishedCellIds(cellIdsFromCatalog(catalog), cellIds);
}

function catalogCellLayerResolution(catalog: CellLayerCatalogV1 | null | undefined): number | null {
  const sample = catalog?.cellIds?.[0];
  if (!sample) return null;
  try {
    const res = h3GetResolution(expandH3CellId(sample));
    return res >= 0 ? res : null;
  } catch {
    return null;
  }
}

/** Align loader tessellation to sparse CDN tiers (e.g. dma r1 when catalog has [1,3,4]). */
export function catalogResolutionForLayer(
  catalog: CellLayerCatalogV1 | null | undefined,
  layer: CellLayerId,
  preferredResolution: number
): number | null {
  const tiers = catalog?.resolutions?.filter((r: number) => Number.isFinite(r) && r >= 0);
  if (tiers?.length) {
    if (tiers.includes(preferredResolution)) return preferredResolution;
    if (layer === 'dma') {
      return Math.min(...tiers);
    }
    const sorted = [...tiers].sort((a, b) => b - a);
    const atOrBelow = sorted.find((r) => r <= preferredResolution);
    return atOrBelow ?? sorted[sorted.length - 1] ?? null;
  }
  return catalogCellLayerResolution(catalog);
}

function cellBoundsIntersectViewport(cellId: string, bounds: ViewportBounds): boolean {
  try {
    const polygon = h3ToPolygon(expandH3CellId(cellId));
    const ring = polygon?.coordinates[0];
    if (!ring?.length) return false;
    let minLat = 90;
    let maxLat = -90;
    let minLng = 180;
    let maxLng = -180;
    for (const [lng, lat] of ring) {
      minLat = Math.min(minLat, lat);
      maxLat = Math.max(maxLat, lat);
      minLng = Math.min(minLng, lng);
      maxLng = Math.max(maxLng, lng);
    }
    return !(
      maxLat < bounds.south ||
      minLat > bounds.north ||
      maxLng < bounds.west ||
      minLng > bounds.east
    );
  } catch {
    return false;
  }
}

/** Sparse CDN index — pick published catalog cells whose centers fall in the viewport. */
export function catalogCellIdsForViewport(
  catalog: CellLayerCatalogV1,
  bounds: ViewportBounds,
  options: {
    layer: CellLayerId;
    preferredResolution: number;
    centerLat: number;
    centerLng: number;
    maxCells?: number;
  }
): string[] {
  const catalogIds = cellIdsFromCatalog(catalog);
  if (!catalogIds?.size) return [];

  const targetRes =
    catalogResolutionForLayer(catalog, options.layer, options.preferredResolution) ??
    options.preferredResolution;

  let candidates = [...catalogIds].filter((cellId) => {
    try {
      return h3GetResolution(expandH3CellId(cellId)) === targetRes;
    } catch {
      return false;
    }
  });

  candidates = candidates.filter((cellId) => cellBoundsIntersectViewport(cellId, bounds));

  if (options.maxCells != null && candidates.length > options.maxCells) {
    if (options.layer === 'dma') {
      candidates = prioritizeH3CellsForViewport(candidates, {
        bounds,
        centerLat: options.centerLat,
        centerLng: options.centerLng,
        limit: options.maxCells,
      });
    } else {
      candidates = prioritizeH3CellsNearCenter(
        candidates,
        options.centerLat,
        options.centerLng,
        options.maxCells
      );
    }
  }

  return candidates;
}

function publishedCellIds(catalogIds: Set<string> | null, cellIds: readonly string[]): string[] {
  if (catalogIds === null || !catalogIds.size) return [];
  const out = new Set<string>();
  for (const raw of cellIds) {
    const published = resolvePublishedCellLayerId(raw, catalogIds);
    if (published) out.add(published);
  }
  return [...out];
}

export function clearCellLayerCatalogCache(): void {
  cachedCellLayerCatalog = undefined;
  cachedCellLayerCatalogIds = undefined;
  clearPublishedCellLayerIdsCache();
}

export async function fetchCellLayerCatalog(
  options: ShapesCdnFetchOptions = {}
): Promise<CellLayerCatalogV1 | null> {
  if (cachedCellLayerCatalog !== undefined) {
    return cachedCellLayerCatalog;
  }
  const baseUrl = resolveShapesCdnBaseUrl(options.baseUrl);
  const url = resolveShapesCdnUrl(baseUrl, globeH3LayerCatalogUrl());
  try {
    const catalog = await fetchShapesCdnJson<CellLayerCatalogV1>(url, options);
    if (catalog?.version !== 1 || !catalog.urlPattern) {
      cachedCellLayerCatalog = null;
      cachedCellLayerCatalogIds = null;
      syncPublishedCellLayerIds(null);
      return null;
    }
    cachedCellLayerCatalog = catalog;
    cachedCellLayerCatalogIds = cellIdsFromCatalog(catalog);
    syncPublishedCellLayerIds(cachedCellLayerCatalogIds);
    return catalog;
  } catch {
    cachedCellLayerCatalog = null;
    cachedCellLayerCatalogIds = null;
    syncPublishedCellLayerIds(null);
    return null;
  }
}

export async function probeCellLayerCatalog(options: ShapesCdnFetchOptions = {}): Promise<boolean> {
  const catalog = await fetchCellLayerCatalog(options);
  return catalog != null && catalog.count > 0;
}

const sharedCacheByBaseUrl = new Map<string, CellBundleCache>();

function cacheKey(baseUrl: string | undefined): string {
  return (baseUrl ?? '').trim().toLowerCase() || '__default__';
}

function getCache(baseUrl: string | undefined): CellBundleCache {
  const key = cacheKey(baseUrl);
  let cache = sharedCacheByBaseUrl.get(key);
  if (!cache) {
    cache = {
      cachedBundleByCellId: new Map(),
      inflightBundleByCellId: new Map(),
      missingBundleByCellId: new Set(),
    };
    sharedCacheByBaseUrl.set(key, cache);
  }
  return cache;
}

export function clearCellLayerCache(baseUrl?: string): void {
  if (baseUrl !== undefined) {
    sharedCacheByBaseUrl.delete(cacheKey(baseUrl));
    return;
  }
  sharedCacheByBaseUrl.clear();
}

export function pickLayersFromBundle(
  bundle: CellLayerBundleV1,
  layers: readonly CellLayerId[]
): GeoJSON.FeatureCollection | null {
  const features: GeoJSON.Feature[] = [];
  for (const layer of layers) {
    const collection = bundle.layers[layer];
    if (collection?.features?.length) {
      features.push(...collection.features);
    }
  }
  if (!features.length) return null;
  return { type: 'FeatureCollection', features };
}

export function createCellLayerLoader(options: CellLayerLoaderOptions = {}) {
  const baseUrl = resolveShapesCdnBaseUrl(options.baseUrl);
  const cache = getCache(baseUrl);

  function fetchOptions(): ShapesCdnFetchOptions {
    return {
      baseUrl: options.baseUrl,
      init: options.getRequestInit?.() ?? options.init,
    };
  }

  function cellBundleUrl(cellId: string): string {
    return resolveShapesCdnUrl(baseUrl, globeH3BundleUrl(cellId));
  }

  function emitCellBundleRequest(detail: CellLayerBundleRequestDetail): void {
    notifyCellLayerBundleRequest(detail);
    options.onCellBundleRequest?.(detail);
  }

  async function fetchCellBundle(
    cellId: string,
    context?: { layer?: CellLayerId }
  ): Promise<CellLayerBundleV1 | null> {
    const id = canonicalCellLayerCellId(cellId);
    const catalogIds =
      cachedCellLayerCatalogIds ?? cellIdsFromCatalog(await fetchCellLayerCatalog(fetchOptions()));
    const publishedId = catalogIds?.size ? resolvePublishedCellLayerId(id, catalogIds) : null;
    if (!publishedId) {
      cache.missingBundleByCellId.add(id);
      return null;
    }
    const url = cellBundleUrl(publishedId);
    const cached = cache.cachedBundleByCellId.get(publishedId);
    if (cached) {
      emitCellBundleRequest({ cellId: publishedId, url, layer: context?.layer, cached: true });
      return cached;
    }
    if (cache.missingBundleByCellId.has(id) || cache.missingBundleByCellId.has(publishedId)) {
      return null;
    }

    const inflight = cache.inflightBundleByCellId.get(publishedId);
    if (inflight) {
      emitCellBundleRequest({ cellId: publishedId, url, layer: context?.layer, inflight: true });
      return inflight;
    }

    emitCellBundleRequest({ cellId: publishedId, url, layer: context?.layer });

    const promise = (async () => {
      try {
        const bundle = await fetchShapesCdnJson<CellLayerBundleV1>(url, fetchOptions());
        if (bundle?.version !== 1 || !bundle.layers) {
          cache.missingBundleByCellId.add(publishedId);
          return null;
        }
        cache.cachedBundleByCellId.set(publishedId, bundle);
        return bundle;
      } catch {
        cache.missingBundleByCellId.add(publishedId);
        return null;
      } finally {
        cache.inflightBundleByCellId.delete(publishedId);
      }
    })();

    cache.inflightBundleByCellId.set(publishedId, promise);
    return promise;
  }

  async function loadLayerForViewport<TId extends string>(options: {
    viewport: CellLayerViewport;
    layer: CellLayerId;
    target: Map<TId, GeoJSON.Feature>;
    getFeatureId: (feature: GeoJSON.Feature) => TId | null;
    onShardMerged?: (detail: { cellId: string; featureCount: number }) => void;
    /** When false, merge new viewport cells without clearing existing features. Default false. */
    replace?: boolean;
    /** Tracks loaded H3 cell ids across viewport pans (used with replace:false). */
    loadedCellIds?: Set<string>;
  }): Promise<{ requestedCells: number; loadedCells: number; features: number }> {
    let resolution = cellLayerResolutionForZoom(options.viewport.zoom, options.layer);
    if (resolution == null) {
      if (options.replace !== false || options.loadedCellIds?.size) {
        options.target.clear();
        options.loadedCellIds?.clear();
      }
      return { requestedCells: 0, loadedCells: 0, features: 0 };
    }

    const catalogForResolution =
      cachedCellLayerCatalog ?? (await fetchCellLayerCatalog(fetchOptions()));
    if (!catalogForResolution?.cellIds?.length) {
      if (options.replace !== false || options.loadedCellIds?.size) {
        options.target.clear();
        options.loadedCellIds?.clear();
      }
      return { requestedCells: 0, loadedCells: 0, features: 0 };
    }

    const catalogRes = catalogResolutionForLayer(catalogForResolution, options.layer, resolution);
    if (catalogRes != null) {
      resolution = catalogRes;
    }

    const maxCells =
      options.layer === 'dma'
        ? DMA_CELL_LAYER_MAX_CELLS[resolution]
        : CELL_LAYER_MAX_CELLS[resolution];

    const cellIds =
      options.layer === 'dma'
        ? catalogCellIdsForViewport(catalogForResolution, options.viewport.bounds, {
            layer: options.layer,
            preferredResolution: resolution,
            centerLat: options.viewport.centerLat,
            centerLng: options.viewport.centerLng,
            maxCells,
          })
        : filterViewportCellIdsForCatalog(
            catalogForResolution,
            h3CellIdsForViewportLoad({
              bounds: options.viewport.bounds,
              centerLat: options.viewport.centerLat,
              centerLng: options.viewport.centerLng,
              resolution,
              maxCells,
            })
          );

    return loadFeatureCollectionShardsForH3Cells({
      cellIds,
      target: options.target,
      fetchShard: async (cellId) => {
        const bundle = await fetchCellBundle(cellId, { layer: options.layer });
        if (!bundle) return null;
        return pickLayersFromBundle(bundle, [options.layer]);
      },
      getFeatureId: options.getFeatureId,
      onShardMerged: options.onShardMerged,
      replace: options.replace ?? false,
      loadedCellIds: options.loadedCellIds,
    });
  }

  return {
    fetchCellBundle,
    fetchCellLayerCatalog,
    loadLayerForViewport,
    cellLayerResolutionForZoom,
  };
}
