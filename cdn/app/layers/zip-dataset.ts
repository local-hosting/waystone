import { datasetFetchBaseUrl } from '../map/dataset-options.js';
import { createOutlineOps } from '../map/outline-ops.js';
import { fetchZipFeatures, resolveShapesCdnBaseUrl } from '../client/index.js';
import type { LayerDatasetContext, LayerDatasetHandle } from '@local-hosting/waystone/ui/layer-datasets';
import { buildOutlineLayerConfig, mountLoadedOutlineDataset } from '@local-hosting/waystone/ui/layer-dataset-shared';

export const ZIP_DATASET_IDS = {
  polygonSourceId: 'ws-dataset-zip',
  lineSourceId: 'ws-dataset-zip-line-src',
  fillLayerId: 'ws-dataset-zip-fill',
  lineLayerId: 'ws-dataset-zip-line',
} as const;

const zipOutlineOps = createOutlineOps('zip');

export async function mountZipDataset(ctx: LayerDatasetContext): Promise<LayerDatasetHandle | null> {
  const zipSlugs = ctx.options.slugs;
  if (!zipSlugs?.length) {
    console.warn('[ws-layer] zip dataset requires slugs (comma-separated ZIP codes)');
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
