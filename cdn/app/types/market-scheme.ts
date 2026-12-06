import type { GlobeCountry } from './globe.js';

/** Registered market scheme id (US Nielsen DMA today; CA CMA later). */
export type MarketSchemeId = 'dma';

export type MarketScheme = {
  id: MarketSchemeId;
  country: GlobeCountry;
  provider: 'nielsen';
  label: string;
  /** CDN path under country without leading slash, e.g. country/us/market/dma */
  basePath: string;
  browsePath: string;
};

export const US_DMA_SCHEME: MarketScheme = {
  id: 'dma',
  country: 'us',
  provider: 'nielsen',
  label: 'Designated Market Area',
  basePath: 'country/us/market/dma',
  browsePath: '/country/us/market/dma',
};
