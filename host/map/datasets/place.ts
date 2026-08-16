import { datasetAttr, datasetFetchBaseUrl } from '../dataset-options.js';
import { applyAdminOutlineFill } from '../admin-outline-fill.js';
import { createOutlineOps } from '../outline-ops.js';
import {
  fetchStateCitiesGeoJson,
  fetchStatePlaceFeature,
  fetchStatePlacesForViewport,
  resolveGlobeCdnBaseUrl,
} from '@doppler-group/globe-static/client';
import { mapViewportBounds } from '@doppler-group/geokit/h3';
import type { LayerDatasetContext, LayerDatasetHandle, LayerDatasetOptions } from '@doppler-group/geokit/ui/layer-datasets';
import {
  bindOutlineViewportRefresh,
  buildOutlineLayerConfig,
  mountLoadedOutlineDataset,
  type OutlineLayerConfig,
} from '@doppler-group/geokit/ui/layer-dataset-shared';

const PLACE_VIEWPORT_SYNC_DEBOUNCE_MS = 400;

export const PLACE_DATASET_IDS = {
  polygonSourceId: 'gk-dataset-place',
  lineSourceId: 'gk-dataset-place-line-src',
  fillLayerId: 'gk-dataset-place-fill',
  lineLayerId: 'gk-dataset-place-line',
} as const;

const placeOutlineOps = createOutlineOps('place');

function placeConfig(options: LayerDatasetOptions): OutlineLayerConfig {
  return buildOutlineLayerConfig(PLACE_DATASET_IDS, options, {
    lineColor: 'rgba(147, 197, 253, 0.55)',
    lineWidth: 1,
    minzoom: 7,
  });
}

async function loadPlaceFeatures(ctx: LayerDatasetContext): Promise<GeoJSON.FeatureCollection | null> {
  const { map, options, getRequestInit } = ctx;
  const state = datasetAttr(options, 'state')?.trim().toLowerCase();
  if (!state) {
    console.warn('[gk-layer] place dataset requires state attribute');
    return null;
  }
  const mode = options.mode ?? 'viewport';
  const baseUrl = resolveGlobeCdnBaseUrl(datasetFetchBaseUrl(options));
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

function placeViewportLoader(ctx: LayerDatasetContext): () => Promise<GeoJSON.FeatureCollection | null> {
  const state = datasetAttr(ctx.options, 'state')!.trim().toLowerCase();
  const baseUrl = resolveGlobeCdnBaseUrl(datasetFetchBaseUrl(ctx.options));
  const fetchOptions = { baseUrl, init: ctx.getRequestInit?.() ?? undefined };
  return async () => {
    const viewport = mapViewportBounds(ctx.map);
    if (!viewport?.bounds) return null;
    const { west, south, east, north } = viewport.bounds;
    return fetchStatePlacesForViewport(state, west, south, east, north, fetchOptions);
  };
}

export async function mountPlaceDataset(ctx: LayerDatasetContext): Promise<LayerDatasetHandle | null> {
  if (!datasetAttr(ctx.options, 'state')?.trim()) {
    console.warn('[gk-layer] place dataset requires state attribute');
    return null;
  }
  let config = placeConfig(ctx.options);
  config = await applyAdminOutlineFill(
    config as Parameters<typeof applyAdminOutlineFill>[0],
    ctx.options,
    'dma',
    ctx
  );
  const mode = ctx.options.mode ?? 'viewport';
  return mountLoadedOutlineDataset(ctx, config, loadPlaceFeatures, placeOutlineOps, {
    hitLayerIds: (c) => (c.options.interactive ? [config.fillLayerId] : undefined),
    afterMount:
      mode === 'viewport'
        ? (mountCtx, mountConfig) =>
            bindOutlineViewportRefresh(
              mountCtx.map,
              placeViewportLoader(mountCtx),
              mountConfig,
              placeOutlineOps,
              PLACE_VIEWPORT_SYNC_DEBOUNCE_MS
            )
        : undefined,
  });
}
