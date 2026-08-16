import type { AdminOutlineLayerConfig } from './admin-outline-layer.js';
import type { LayerDatasetContext, LayerDatasetOptions } from '@doppler-group/geokit/ui/layer-datasets';
import {
  type AdminColorMode,
  getGlobeCdnMapPaintConfig,
} from './config.js';

export function defaultAdminColorMode(dataset: string): AdminColorMode | undefined {
  if (dataset === 'state') return 'region';
  if (dataset === 'county' || dataset === 'place' || dataset === 'city') return 'dma';
  return undefined;
}

export async function applyAdminOutlineFill(
  config: AdminOutlineLayerConfig,
  options: LayerDatasetOptions,
  defaultMode: AdminColorMode | undefined,
  ctx: Pick<LayerDatasetContext, 'options' | 'getRequestInit'>
): Promise<AdminOutlineLayerConfig> {
  const resolveAdminFillPaint = getGlobeCdnMapPaintConfig().resolveAdminFillPaint;
  if (!resolveAdminFillPaint) return config;

  const colorMode = (options.attrs?.['color-mode'] as AdminColorMode | undefined) ?? defaultMode;
  const fill = await resolveAdminFillPaint({
    colorMode,
    fillOpacity: options.fillOpacity,
    baseUrl: options.baseUrl,
    getRequestInit: ctx.getRequestInit,
  });
  if (!fill) return config;
  return { ...config, fillColor: fill.fillColor, fillOpacity: fill.fillOpacity };
}
