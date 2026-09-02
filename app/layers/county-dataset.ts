import { datasetFetchBaseUrl } from '../map/dataset-options.js';
import { applyBoundaryOutlineFill } from '../map/boundary-outline-fill.js';
/**
 * County outline preset — H3 cell bundles (`/h3/{cellId}.json`).
 */

import {
  createCellLayerLoader,
  fetchCountyShapeFeature,
  COUNTY_H3_MIN_ZOOM,
  countyFeaturesToCollection,
  resolveShapesCdnBaseUrl,
} from '@doppler-group/fieldwise-shapes/client';
import { bindIncrementalViewportSync } from '@doppler-group/geokit/ui/geojson-loader';
import { boundaryOutlinePreset, refreshBoundaryOutlineForPreset } from '../map/boundary-outline-preset.js';
import type {
  LayerDatasetContext,
  LayerDatasetHandle,
  LayerDatasetOptions,
} from '@doppler-group/geokit/ui/layer-datasets';
import {
  mountLoadedOutlineDataset,
  attachOutlineLayers,
  buildOutlineLayerConfig,
  createOutlineLayerHandle,
  dispatchLayerShardEvent,
  loadCellLayerForViewport,
  mapDatasetZoom,
  resolveDatasetBeforeLayerId,
  type OutlineLayerConfig,
  type CellLayerLoaderForViewport,
  type OutlineLayerOps,
} from '@doppler-group/geokit/ui/layer-dataset-shared';

export const COUNTY_DATASET_IDS = {
  polygonSourceId: 'gk-dataset-county',
  lineSourceId: 'gk-dataset-county-line-src',
  fillLayerId: 'gk-dataset-county-fill',
  lineLayerId: 'gk-dataset-county-line',
} as const;

const countyOutlineOps = {
  ...boundaryOutlinePreset('county'),
  refresh: (map, features, config) => refreshBoundaryOutlineForPreset(map, features, config),
} as OutlineLayerOps;

function countyConfig(options: LayerDatasetOptions): OutlineLayerConfig {
  return buildOutlineLayerConfig(COUNTY_DATASET_IDS, options, {
    lineColor: 'rgba(255, 255, 255, 0.22)',
    lineWidth: 0.45,
    minzoom: options.minzoom ?? COUNTY_H3_MIN_ZOOM,
  });
}

export async function mountCountyDataset(
  ctx: LayerDatasetContext
): Promise<LayerDatasetHandle | null> {
  const { map, options, getRequestInit, element } = ctx;
  const mode = options.mode ?? 'viewport';
  const slugs = options.slugs;

  if (mode === 'slugs' && slugs?.length) {
    let config = countyConfig(options);
    config = await applyBoundaryOutlineFill(config as Parameters<typeof applyBoundaryOutlineFill>[0], options, 'dma', ctx);
    const baseUrl = resolveShapesCdnBaseUrl(datasetFetchBaseUrl(options));
    return mountLoadedOutlineDataset(
      ctx,
      config,
      async ({ getRequestInit: reqInit }) => {
        const features: GeoJSON.Feature[] = [];
        for (const fips of slugs) {
          const feature = await fetchCountyShapeFeature(fips, {
            baseUrl,
            init: reqInit?.() ?? undefined,
          });
          if (feature) features.push(feature);
        }
        return features.length ? { type: 'FeatureCollection', features } : null;
      },
      countyOutlineOps,
      {
        hitLayerIds: options.interactive ? [config.fillLayerId] : undefined,
      }
    );
  }

  let config = countyConfig(options);
  config = await applyBoundaryOutlineFill(config as Parameters<typeof applyBoundaryOutlineFill>[0], options, 'dma', ctx);
  const baseUrl = resolveShapesCdnBaseUrl(datasetFetchBaseUrl(options));
  const beforeLayerId = resolveDatasetBeforeLayerId(map, options);
  const cellLoader = createCellLayerLoader({ baseUrl, getRequestInit });
  const features = new Map<string, GeoJSON.Feature>();
  const loadedCellIds = new Set<string>();
  let viewportResolution: number | null = null;
  const empty: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

  attachOutlineLayers(map, empty, config, countyOutlineOps, beforeLayerId);

  const refreshFromTarget = () => {
    const collection = countyFeaturesToCollection(features);
    if (!collection.features.length) return collection;
    refreshBoundaryOutlineForPreset(map, collection, config);
    return collection;
  };

  const runViewportLoad = async () => {
    const zoom = mapDatasetZoom(map);
    const resolution = cellLoader.cellLayerResolutionForZoom(zoom, 'county');
    if (resolution == null) {
      features.clear();
      loadedCellIds.clear();
      viewportResolution = null;
      refreshBoundaryOutlineForPreset(map, empty, config);
      return null;
    }

    if (viewportResolution != null && viewportResolution !== resolution) {
      features.clear();
      loadedCellIds.clear();
    }
    viewportResolution = resolution;

    const result = await loadCellLayerForViewport({
      map,
      cellLoader: cellLoader as CellLayerLoaderForViewport,
      layer: 'county',
      target: features,
      loadedCellIds,
      getFeatureId: (feature) => {
        const fips = String(
          (feature.properties as { fips?: string } | undefined)?.fips ?? feature.id ?? ''
        )
          .trim()
          .padStart(5, '0');
        return fips || null;
      },
      onShardMerged: ({ cellId, featureCount }) =>
        dispatchLayerShardEvent(element, { cellId, featureCount, layer: 'county' }),
    });

    if (result && result.features > 0) {
      return refreshFromTarget();
    }
    return null;
  };

  const cleanupViewport = bindIncrementalViewportSync({
    map,
    load: async () => {
      await runViewportLoad();
    },
  });

  await runViewportLoad();

  return createOutlineLayerHandle(map, config, countyOutlineOps.remove, {
    hitLayerIds: options.interactive ? [config.fillLayerId] : undefined,
    cleanupExtra: cleanupViewport,
  });
}
