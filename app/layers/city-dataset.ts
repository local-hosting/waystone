import { datasetAttr, datasetFetchBaseUrl } from '../map/dataset-options.js';
import { applyBoundaryOutlineFill } from '../map/boundary-outline-fill.js';
import { createOutlineOps } from '../outline-ops.js';
import {
  fetchStateCitiesGeoJson,
  fetchStatePlaceFeature,
  fetchStatePlacesForViewport,
  resolveShapesCdnBaseUrl,
} from '@doppler-group/fieldwise-shapes/client';
import { mapViewportBounds } from '@doppler-group/geokit/h3';
import type { LayerDatasetContext, LayerDatasetHandle, LayerDatasetOptions } from '@doppler-group/geokit/ui/layer-datasets';
import {
  bindOutlineViewportRefresh,
  buildOutlineLayerConfig,
  mountLoadedOutlineDataset,
  type OutlineLayerConfig,
} from '@doppler-group/geokit/ui/layer-dataset-shared';

const CITY_VIEWPORT_SYNC_DEBOUNCE_MS = 400;

export const CITY_DATASET_IDS = {
  polygonSourceId: 'gk-dataset-city',
  lineSourceId: 'gk-dataset-city-line-src',
  fillLayerId: 'gk-dataset-city-fill',
  lineLayerId: 'gk-dataset-city-line',
} as const;

const cityOutlineOps = createOutlineOps('city');

function cityConfig(options: LayerDatasetOptions): OutlineLayerConfig {
  return buildOutlineLayerConfig(CITY_DATASET_IDS, options, {
    lineColor: 'rgba(147, 197, 253, 0.55)',
    lineWidth: 1,
    minzoom: 7,
  });
}

async function loadCityFeatures(ctx: LayerDatasetContext): Promise<GeoJSON.FeatureCollection | null> {
  const { map, options, getRequestInit } = ctx;
  const state = datasetAttr(options, 'state')?.trim().toLowerCase();
  if (!state) {
    console.warn('[gk-layer] city dataset requires state attribute');
    return null;
  }
  const mode = options.mode ?? 'viewport';
  const baseUrl = resolveShapesCdnBaseUrl(datasetFetchBaseUrl(options));
  const fetchOptions = { baseUrl, init: getRequestInit?.() ?? undefined };
  if (mode === 'slugs' && options.slugs?.length) {
    const features: GeoJSON.Feature[] = [];
    for (const slug of options.slugs) {
      const feature = await fetchStatePlaceFeature(state, slug, fetchOptions);
      if (feature) features.push(feature);
    }
    return features.length ? { type: 'FeatureCollection', features } : null;
  }
  if (mode === 'viewport') {
    const viewport = mapViewportBounds(map);
    if (viewport?.bounds) {
      const { west, south, east, north } = viewport.bounds;
      return fetchStatePlacesForViewport(state, west, south, east, north, fetchOptions);
    }
    return null;
  }
  return fetchStateCitiesGeoJson(state, fetchOptions);
}

function cityViewportLoader(ctx: LayerDatasetContext): () => Promise<GeoJSON.FeatureCollection | null> {
  const state = datasetAttr(ctx.options, 'state')!.trim().toLowerCase();
  const baseUrl = resolveShapesCdnBaseUrl(datasetFetchBaseUrl(ctx.options));
  const fetchOptions = { baseUrl, init: ctx.getRequestInit?.() ?? undefined };
  return async () => {
    const viewport = mapViewportBounds(ctx.map);
    if (!viewport?.bounds) return null;
    const { west, south, east, north } = viewport.bounds;
    return fetchStatePlacesForViewport(state, west, south, east, north, fetchOptions);
  };
}

export async function mountCityDataset(ctx: LayerDatasetContext): Promise<LayerDatasetHandle | null> {
  if (!datasetAttr(ctx.options, 'state')?.trim()) {
    console.warn('[gk-layer] city dataset requires state attribute');
    return null;
  }
  let config = cityConfig(ctx.options);
  config = await applyBoundaryOutlineFill(
    config as Parameters<typeof applyBoundaryOutlineFill>[0],
    ctx.options,
    'dma',
    ctx
  );
  const mode = ctx.options.mode ?? 'viewport';
  return mountLoadedOutlineDataset(ctx, config, loadCityFeatures, cityOutlineOps, {
    hitLayerIds: (c) => (c.options.interactive ? [config.fillLayerId] : undefined),
    afterMount:
      mode === 'viewport'
        ? (mountCtx, mountConfig) =>
            bindOutlineViewportRefresh(
              mountCtx.map,
              cityViewportLoader(mountCtx),
              mountConfig,
              cityOutlineOps,
              CITY_VIEWPORT_SYNC_DEBOUNCE_MS
            )
        : undefined,
  });
}
