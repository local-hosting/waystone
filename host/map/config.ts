export type DmaMarketColorInput = {
  slug: string;
  region: string;
};

export type DmaColorOptions = {
  darkVariant?: boolean;
  fallbackNeutral?: string;
};

export type AdminFillPaint = {
  fillColor: string | unknown[];
  fillOpacity: number;
};

export type AdminColorMode = 'outline' | 'region' | 'dma';

export type GlobeCdnMapPaintConfig = {
  resolveAdminFillPaint?: (args: {
    colorMode?: AdminColorMode;
    fillOpacity?: number;
    baseUrl?: string;
    getRequestInit?: () => RequestInit;
  }) => Promise<AdminFillPaint | null>;
  buildDmaSlugColorExpression?: (
    markets: readonly DmaMarketColorInput[],
    options?: DmaColorOptions & { marketSlug?: string | null; solidColor?: string }
  ) => string | unknown[];
  buildDmaRegionColorExpression?: (fallback?: string) => unknown[];
  buildDmaFillOpacityExpression?: (
    show: boolean,
    options: {
      assignedOpacity: number;
      highlightOpacity: number;
      unassignedOpacity: number;
    }
  ) => number | unknown[];
  buildDmaLineOpacityExpression?: (options: {
    showAllOutlines: boolean;
    highlightOpacity?: number;
  }) => number | unknown[];
  buildDmaHighlightOutlineColorExpression?: (marketColor: unknown) => unknown[];
};

let paintConfig: GlobeCdnMapPaintConfig = {};

export function configureGlobeCdnMap(config: GlobeCdnMapPaintConfig): void {
  paintConfig = { ...paintConfig, ...config };
}

export function getGlobeCdnMapPaintConfig(): GlobeCdnMapPaintConfig {
  return paintConfig;
}

export function resetGlobeCdnMapPaintConfig(): void {
  paintConfig = {};
}
