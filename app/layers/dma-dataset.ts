import { datasetAttr, datasetFetchBaseUrl, datasetHasAttr } from '../map/dataset-options.js';
/**
 * DMA CDN choropleth preset — `/h3/{cellId}.json` + per-market slugs.
 */

import {
  fetchDmaMarketShapeFeature,
  mergeDmaFeaturesBySlug,
  dmaFeaturesToCollection,
  resolveShapesCdnBaseUrl,

  createCellLayerLoader,
  fetchCellLayerCatalog,
} from '@doppler-group/fieldwise-shapes/client';
import { bindIncrementalViewportSync } from '@local-hosting/geokit/ui/geojson-loader';
import { buildChoroplethFillPaint } from '@local-hosting/geokit/ui/choropleth-fill-paint';
import { CHOROPLETH_BOUNDARY_GEOJSON_SOURCE_OPTIONS } from '@local-hosting/geokit/ui/geojson-source-options';
import { fetchShapesCdnDmaColorCatalog } from '../layers/dma-color-catalog.js';
import { getShapesCdnMapPaintConfig, type DmaMarketColorInput } from '../map/config.js';
import { datasetFillLayerId, stackGkOutlineLayersAboveDatasetFill } from '@local-hosting/geokit/ui/layer-stack';
import type { LayerDatasetContext, LayerDatasetHandle } from '@local-hosting/geokit/ui/layer-datasets';
import {
  dispatchLayerShardEvent,
  findDatasetAnchorBeforeId,
  loadCellLayerForViewport,
} from '@local-hosting/geokit/ui/layer-dataset-shared';

const TRANSPARENT_OUTLINE = 'rgba(0, 0, 0, 0)';
const DEFAULT_FILL_OPACITY = 0.28;
const HIGHLIGHT_FILL_OPACITY = 0.38;
const UNASSIGNED_FILL_OPACITY = 0.06;
const DEFAULT_DMA_LINE_WIDTH: unknown[] = [
  'interpolate',
  ['linear'],
  ['zoom'],
  3,
  0.5,
  6,
  0.75,
  9,
  1,
];
const HIGHLIGHT_LINE_OPACITY = 0.85;

export const DMA_DATASET_IDS = {
  sourceId: 'gk-dataset-dma',
  fillLayerId: 'gk-dataset-dma-fill',
  lineLayerId: 'gk-dataset-dma-line',
} as const;

function slugFilterExpression(slugs: readonly string[] | undefined): unknown[] | undefined {
  if (!slugs?.length) return undefined;
  if (slugs.length === 1) return ['==', ['get', 'slug'], slugs[0]!];
  return ['in', ['get', 'slug'], ['literal', [...slugs]]];
}

function fillOpacityExpression(visible: boolean, assignedOpacity: number): unknown[] | number {
  const paint = getShapesCdnMapPaintConfig();
  if (!paint.buildDmaFillOpacityExpression) return visible ? assignedOpacity : 0;
  return paint.buildDmaFillOpacityExpression(visible, {
    assignedOpacity,
    highlightOpacity: HIGHLIGHT_FILL_OPACITY,
    unassignedOpacity: UNASSIGNED_FILL_OPACITY,
  });
}

function dmaSlugId(feature: GeoJSON.Feature): string | null {
  const slug = String((feature.properties as { slug?: string })?.slug ?? feature.id ?? '')
    .trim()
    .toLowerCase();
  return slug || null;
}

async function loadDmaMarketShapes(
  slugs: readonly string[],
  target: Map<string, GeoJSON.Feature>,
  options: { cdnBase?: string; getRequestInit?: () => RequestInit }
): Promise<number> {
  let added = 0;
  await Promise.all(
    slugs.map(async (raw) => {
      const slug = raw.trim().toLowerCase();
      if (!slug) return;
      try {
        const feature = await fetchDmaMarketShapeFeature(slug, {
          baseUrl: datasetFetchBaseUrl(options),
          init: options.getRequestInit?.(),
        });
        if (!feature) return;
        added += mergeDmaFeaturesBySlug(target, {
          type: 'FeatureCollection',
          features: [feature],
        });
      } catch {
        /* market shard unavailable */
      }
    })
  );
  return added;
}

export async function mountDmaDataset(
  ctx: LayerDatasetContext
): Promise<LayerDatasetHandle | null> {
  const { map, options, getRequestInit, element } = ctx;
  const mode = options.mode ?? 'viewport';
  const slugs = options.slugs;
  const baseUrl = resolveShapesCdnBaseUrl(datasetFetchBaseUrl(options));
  const cellLoader = createCellLayerLoader({ baseUrl, getRequestInit }) as import('@local-hosting/geokit/ui/layer-dataset-shared').CellLayerLoaderForViewport;

  const cellCatalog = await fetchCellLayerCatalog({
    baseUrl: datasetFetchBaseUrl(options),
    init: options.getRequestInit?.() ?? options.init,
  });
  const useCellLayers = cellCatalog != null && cellCatalog.count > 0;
  if (!useCellLayers && mode === 'viewport') return null;

  const features = new Map<string, GeoJSON.Feature>();
  const { sourceId, fillLayerId, lineLayerId } = DMA_DATASET_IDS;

  const dmaRegion = datasetAttr(options, 'dma-region')?.trim().toLowerCase();
  let catalog: DmaMarketColorInput[] =
    slugs?.length && mode === 'slugs'
      ? slugs.map((slug) => ({
          slug: slug.trim().toLowerCase(),
          region: dmaRegion ?? 'unknown',
        }))
      : [];

  // Cell viewport bundles ship DMA polygons under /h3/{id}.json — skip legacy
  // /country/us/dma/regions/index.json when cell layers are published (common local dev).
  if (catalog.length === 0 && mode === 'viewport' && !useCellLayers) {
    catalog = await fetchShapesCdnDmaColorCatalog({
      cdnBase: datasetFetchBaseUrl(options),
      init: options.getRequestInit?.() ?? options.init,
    });
  }

  const paint = getShapesCdnMapPaintConfig();
  const dmaColorOptions = datasetHasAttr(options, 'dark-variant') ? { darkVariant: true as const } : undefined;
  const colorExpression =
    options.fillColor ??
    (catalog.length > 0 && paint.buildDmaSlugColorExpression
      ? paint.buildDmaSlugColorExpression(catalog, dmaColorOptions)
      : paint.buildDmaRegionColorExpression?.() ?? '#666666');
  const showAllOutlines = Boolean(options.lineColor);
  const lineColor = options.lineColor ?? colorExpression;
  const lineWidth = options.lineWidth ?? DEFAULT_DMA_LINE_WIDTH;
  const lineOpacity =
    paint.buildDmaLineOpacityExpression?.({
      showAllOutlines,
      highlightOpacity: HIGHLIGHT_LINE_OPACITY,
    }) ?? HIGHLIGHT_LINE_OPACITY;
  const fillOutlineColor = showAllOutlines
    ? TRANSPARENT_OUTLINE
    : (paint.buildDmaHighlightOutlineColorExpression?.(options.outlineColor ?? colorExpression) ??
        options.outlineColor ??
        colorExpression);
  const beforeLayerId = options.beforeLayerId ?? findDatasetAnchorBeforeId(map);
  const slugFilter = mode === 'slugs' ? slugFilterExpression(slugs) : undefined;
  const assignedOpacity = options.fillOpacity ?? DEFAULT_FILL_OPACITY;
  const visible = options.visible !== false;

  if (map.getSource?.(sourceId)) {
    map.removeLayer?.(lineLayerId);
    map.removeLayer?.(fillLayerId);
    map.removeSource?.(sourceId);
  }

  let flushScheduled = false;
  const flushFeaturesNow = () => {
    map.getSource?.(sourceId)?.setData?.(dmaFeaturesToCollection(features));
  };
  const flushFeatures = () => {
    if (flushScheduled) return;
    flushScheduled = true;
    requestAnimationFrame(() => {
      flushScheduled = false;
      flushFeaturesNow();
    });
  };

  map.addSource?.(sourceId, {
    type: 'geojson',
    data: dmaFeaturesToCollection(features),
    promoteId: 'slug',
    ...CHOROPLETH_BOUNDARY_GEOJSON_SOURCE_OPTIONS,
  });

  const fillPaint = buildChoroplethFillPaint(
    map as Parameters<typeof buildChoroplethFillPaint>[0],
    {
      'fill-color': colorExpression,
      'fill-outline-color': fillOutlineColor,
      'fill-opacity': fillOpacityExpression(visible, assignedOpacity),
    }
  );

  const fillLayer: Record<string, unknown> = {
    id: fillLayerId,
    type: 'fill',
    source: sourceId,
    ...(slugFilter ? { filter: slugFilter } : {}),
    paint: fillPaint,
  };

  const lineLayer: Record<string, unknown> = {
    id: lineLayerId,
    type: 'line',
    source: sourceId,
    ...(slugFilter ? { filter: slugFilter } : {}),
    paint: {
      'line-color': lineColor,
      'line-width': lineWidth,
      'line-opacity': lineOpacity,
    },
  };

  if (beforeLayerId && map.getLayer?.(beforeLayerId)) {
    map.addLayer?.(fillLayer, beforeLayerId);
    if (showAllOutlines) {
      map.addLayer?.(lineLayer, beforeLayerId);
    }
  } else {
    map.addLayer?.(fillLayer);
    if (showAllOutlines) {
      map.addLayer?.(lineLayer);
    }
  }

  stackGkOutlineLayersAboveDatasetFill(map, datasetFillLayerId('dma'));

  const loadedCellIds = new Set<string>();

  const loadViewportDma = async () => {
    await loadCellLayerForViewport({
      map,
      cellLoader,
      layer: 'dma',
      target: features,
      loadedCellIds,
      replace: true,
      getFeatureId: dmaSlugId,
      onShardMerged: ({ cellId, featureCount }) => {
        flushFeatures();
        dispatchLayerShardEvent(element, { cellId, featureCount, layer: 'dma' });
      },
    });
    flushFeaturesNow();
  };

  if (mode === 'slugs' && slugs?.length) {
    await loadDmaMarketShapes(slugs, features, { cdnBase: datasetFetchBaseUrl(options), getRequestInit });
    flushFeaturesNow();
  } else {
    await loadViewportDma();
  }

  if (options.highlightSlug) {
    try {
      map.setFeatureState?.(
        { source: sourceId, id: options.highlightSlug.trim().toLowerCase() },
        { highlight: true }
      );
    } catch {
      /* feature may not exist yet */
    }
  }

  let cleanupViewport: (() => void) | null = null;

  if (mode === 'viewport') {
    cleanupViewport = bindIncrementalViewportSync({
      map,
      load: loadViewportDma,
    });
  }

  return {
    sourceId,
    layerId: fillLayerId,
    hitLayerIds: [fillLayerId],
    cleanup: () => {
      cleanupViewport?.();
      try {
        map.removeLayer?.(lineLayerId);
        map.removeLayer?.(fillLayerId);
        map.removeSource?.(sourceId);
      } catch {
        /* map torn down */
      }
    },
    update: (partial) => {
      if (partial.highlightSlug !== undefined) {
        try {
          map.removeFeatureState?.({ source: sourceId });
        } catch {
          /* ignore */
        }
        if (partial.highlightSlug) {
          try {
            map.setFeatureState?.(
              { source: sourceId, id: partial.highlightSlug.trim().toLowerCase() },
              { highlight: true }
            );
          } catch {
            /* ignore */
          }
        }
      }
      if (partial.visible !== undefined && map.getLayer?.(fillLayerId)) {
        map.setPaintProperty?.(
          fillLayerId,
          'fill-opacity',
          fillOpacityExpression(partial.visible, partial.fillOpacity ?? assignedOpacity)
        );
      }
      if (partial.slugs !== undefined && partial.mode === 'slugs') {
        const filter = slugFilterExpression(partial.slugs);
        if (map.getLayer?.(fillLayerId)) map.setFilter?.(fillLayerId, filter ?? null);
        if (showAllOutlines && map.getLayer?.(lineLayerId)) {
          map.setFilter?.(lineLayerId, filter ?? null);
        }
      }
    },
  };
}