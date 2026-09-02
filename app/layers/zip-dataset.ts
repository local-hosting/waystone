import { datasetFetchBaseUrl } from '../map/dataset-options.js';
import { createOutlineOps } from '../outline-ops.js';
import { fetchZipFeatures, resolveShapesCdnBaseUrl } from '@doppler-group/fieldwise-shapes/client';
import type { LayerDatasetContext, LayerDatasetHandle } from '@doppler-group/geokit/ui/layer-datasets';
import { buildOutlineLayerConfig, mountLoadedOutlineDataset } from '@doppler-group/geokit/ui/layer-dataset-shared';

export const ZIP_DATASET_IDS = {
  polygonSourceId: 'gk-dataset-zip',
  lineSourceId: 'gk-dataset-zip-line-src',
  fillLayerId: 'gk-dataset-zip-fill',
  lineLayerId: 'gk-dataset-zip-line',
} as const;

const zipOutlineOps = createOutlineOps('zip');

export async function mountZipDataset(ctx: LayerDatasetContext): Promise<LayerDatasetHandle | null> {
  const zipSlugs = ctx.options.slugs;
  if (!zipSlugs?.length) {
    console.warn('[gk-layer] zip dataset requires slugs (comma-separated ZIP codes)');
    return null;
  }
  const baseUrl = resolveShapesCdnBaseUrl(datasetFetchBaseUrl(ctx.options));
  const config = buildOutlineLayerConfig(ZIP_DATASET_IDS, ctx.options, {
    lineColor: 'rgba(255, 255, 255, 0.18)',
    lineWidth: 0.35,
    minzoom: 10,
  });
  return mountLoadedOutlineDataset(
    ctx,
    config,
    async ({ getRequestInit }) => {
      const zips = await fetchZipFeatures(zipSlugs, { baseUrl, init: getRequestInit?.() ?? undefined });
      return zips.features.length ? zips : null;
    },
    zipOutlineOps,
    { hitLayerIds: (c) => (c.options.interactive ? [config.fillLayerId] : undefined) }
  );
}
