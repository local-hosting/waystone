export type DmaMarketColorInput = {
  slug: string;
  region: string;
};

export type DmaColorOptions = {
  darkVariant?: boolean;
  fallbackNeutral?: string;
};

export type BoundaryFillPaint = {
  fillColor: string | unknown[];
  fillOpacity: number;
};

export type BoundaryColorMode = 'outline' | 'region' | 'dma';

export type ResolveDmaMarketColorCatalogArgs = {
  baseUrl?: string;
  getRequestInit?: () => RequestInit;
};

export type ShapesCdnMapPaintConfig = {
  resolveDmaMarketColorCatalog?: (
    args: ResolveDmaMarketColorCatalogArgs
  ) => Promise<DmaMarketColorInput[]>;
  resolveBoundaryFillPaint?: (args: {
    colorMode?: BoundaryColorMode;
    fillOpacity?: number;
    baseUrl?: string;
    getRequestInit?: () => RequestInit;
  }) => Promise<BoundaryFillPaint | null>;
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

let paintConfig: ShapesCdnMapPaintConfig = {};

export function configureShapesCdnMap(config: ShapesCdnMapPaintConfig): void {
  paintConfig = { ...paintConfig, ...config };
}

export function getShapesCdnMapPaintConfig(): ShapesCdnMapPaintConfig {
  return paintConfig;
}

export function resetShapesCdnMapPaintConfig(): void {
  paintConfig = {};
}
