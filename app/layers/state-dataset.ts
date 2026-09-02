import { datasetFetchBaseUrl } from '../map/dataset-options.js';
import { applyBoundaryOutlineFill } from '../map/boundary-outline-fill.js';
import { createOutlineOps } from '../outline-ops.js';
import {
  fetchStatesBulkGeoJson,
  fetchStateShapeFeature,
  resolveShapesCdnBaseUrl,
} from '@doppler-group/fieldwise-shapes/client';
import type { LayerDatasetContext, LayerDatasetHandle, LayerDatasetOptions } from '@doppler-group/geokit/ui/layer-datasets';
import {
  buildOutlineLayerConfig,
  mountLoadedOutlineDataset,
  type OutlineLayerConfig,
} from '@doppler-group/geokit/ui/layer-dataset-shared';

const DEFAULT_STATE_LINE_WIDTH: unknown[] = [
  'interpolate', ['linear'], ['zoom'], 3, 0.75, 6, 0.9, 9, 1.1,
];

export const STATE_DATASET_IDS = {
  polygonSourceId: 'gk-dataset-state',
  lineSourceId: 'gk-dataset-state-line-src',
  fillLayerId: 'gk-dataset-state-fill',
  lineLayerId: 'gk-dataset-state-line',
} as const;

const stateOutlineOps = createOutlineOps('state');

function stateConfig(options: LayerDatasetOptions): OutlineLayerConfig {
  return buildOutlineLayerConfig(STATE_DATASET_IDS, options, {
    lineColor: 'rgba(255, 255, 255, 0.32)',
    lineWidth: DEFAULT_STATE_LINE_WIDTH,
    lineMinzoom: 2,
  });
}

export async function mountStateDataset(ctx: LayerDatasetContext): Promise<LayerDatasetHandle | null> {
  let config = stateConfig(ctx.options);
  config = await applyBoundaryOutlineFill(
    config as Parameters<typeof applyBoundaryOutlineFill>[0],
    ctx.options,
    'region',
    ctx
  );
  const baseUrl = resolveShapesCdnBaseUrl(datasetFetchBaseUrl(ctx.options));
  const mode = ctx.options.mode ?? 'viewport';
  const slugs = ctx.options.slugs;

  const load = async ({ getRequestInit }: LayerDatasetContext) => {
    if (mode === 'slugs' && slugs?.length) {
      const features: GeoJSON.Feature[] = [];
      for (const slug of slugs) {
        const feature = await fetchStateShapeFeature(slug, { baseUrl, init: getRequestInit?.() ?? undefined });
        if (feature) features.push(feature);
      }
      return features.length
        ? ({ type: 'FeatureCollection', features } satisfies GeoJSON.FeatureCollection)
        : null;
    }
    const states = await fetchStatesBulkGeoJson({ baseUrl, init: getRequestInit?.() ?? undefined });
    return states?.features?.length ? (states as GeoJSON.FeatureCollection) : null;
  };

  return mountLoadedOutlineDataset(ctx, config, load, stateOutlineOps, {
    hitLayerIds: [STATE_DATASET_IDS.fillLayerId],
  });
}
