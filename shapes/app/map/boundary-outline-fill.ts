import type { BoundaryOutlineLayerConfig } from './boundary-outline-layer.js';
import type { LayerDatasetContext, LayerDatasetOptions } from '@local-hosting/waystone/ui/layer-datasets';
import {
  type BoundaryColorMode,
  getShapesCdnMapPaintConfig,
} from './config.js';

export function defaultBoundaryColorMode(dataset: string): BoundaryColorMode | undefined {
  if (dataset === 'state') return 'region';
  if (dataset === 'county' || dataset === 'city') return 'dma';
  return undefined;
}

export async function applyBoundaryOutlineFill(
  config: BoundaryOutlineLayerConfig,
  options: LayerDatasetOptions,
  defaultMode: BoundaryColorMode | undefined,
  ctx: Pick<LayerDatasetContext, 'options' | 'getRequestInit'>
): Promise<BoundaryOutlineLayerConfig> {
  const resolveBoundaryFillPaint = getShapesCdnMapPaintConfig().resolveBoundaryFillPaint;
  if (!resolveBoundaryFillPaint) return config;

  const colorMode = (options.attrs?.['color-mode'] as BoundaryColorMode | undefined) ?? defaultMode;
  const fill = await resolveBoundaryFillPaint({
    colorMode,
    fillOpacity: options.fillOpacity,
    baseUrl: options.baseUrl,
    getRequestInit: ctx.getRequestInit,
  });
  if (!fill) return config;
  return { ...config, fillColor: fill.fillColor, fillOpacity: fill.fillOpacity };
}
