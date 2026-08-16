import { fetchGlobeCdnDmaColorCatalog } from './dma-color-catalog.js';
import {
  ADMIN_DMA_FILL_OPACITY,
  ADMIN_REGION_FILL_OPACITY,
  buildDmaSlugColorExpression,
  buildDmaRegionColorExpression,
} from './utils/dma-colors.js';

export type AdminColorMode = 'outline' | 'region' | 'dma';

export function defaultAdminColorMode(dataset: string): AdminColorMode | undefined {
  if (dataset === 'state') return 'region';
  if (dataset === 'county' || dataset === 'place' || dataset === 'city') return 'dma';
  return undefined;
}

export type AdminFillPaint = { fillColor: string | unknown[]; fillOpacity: number };

export async function resolveAdminFillPaint(args: {
  colorMode?: AdminColorMode;
  fillOpacity?: number;
  baseUrl?: string;
  getRequestInit?: () => RequestInit;
}): Promise<AdminFillPaint | null> {
  const mode = args.colorMode ?? 'outline';
  if (mode === 'outline') return null;
  if (mode === 'region') {
    return {
      fillColor: buildDmaRegionColorExpression(),
      fillOpacity: args.fillOpacity ?? ADMIN_REGION_FILL_OPACITY,
    };
  }
  const catalog = await fetchGlobeCdnDmaColorCatalog({
    cdnBase: args.baseUrl,
    init: args.getRequestInit?.(),
  });
  return {
    fillColor:
      catalog.length > 0 ? buildDmaSlugColorExpression(catalog) : buildDmaRegionColorExpression(),
    fillOpacity: args.fillOpacity ?? ADMIN_DMA_FILL_OPACITY,
  };
}
