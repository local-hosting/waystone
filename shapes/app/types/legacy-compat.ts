import type { CellLayerCatalogV1 } from './cell-layers.js';

/**
 * @legacy-compat — remove when `WAYSTONE_SHAPES_LEGACY_COMPAT` defaults off and clients use `/h3/**`.
 * Legacy cell layer catalog at `/cell/layers/index.json` (live shapes.example schema).
 */
export type LegacyCellLayerCatalogV1 = Omit<CellLayerCatalogV1, 'urlPattern'> & {
  urlPattern: '/cell/{cellId}.json';
};

/**
 * @legacy-compat — remove when `WAYSTONE_SHAPES_LEGACY_COMPAT` defaults off.
 * Top-level `/markets/index.json` browse hub (points at `/markets/dma`).
 */
export type LegacyMarketsBrowseIndexV1 = {
  version: 1;
  browseIndex: string;
  providers: readonly {
    id: string;
    label: string;
    basePath: string;
  }[];
};
