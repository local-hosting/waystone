import type { AdminOutlineLayerConfig } from './admin-outline-layer.js';
import type { LayerDatasetContext, LayerDatasetOptions } from '@doppler-group/geokit/ui/layer-datasets';
import { defaultAdminColorMode, resolveAdminFillPaint, type AdminColorMode } from './admin-color-mode.js';

export async function applyAdminOutlineFill(
  config: AdminOutlineLayerConfig,
  options: LayerDatasetOptions,
  defaultMode: AdminColorMode | undefined,
  ctx: Pick<LayerDatasetContext, 'options' | 'getRequestInit'>
): Promise<AdminOutlineLayerConfig> {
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

export { defaultAdminColorMode };
