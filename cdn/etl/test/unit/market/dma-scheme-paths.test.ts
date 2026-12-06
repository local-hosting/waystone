import { describe, expect, it } from 'vitest';
import { US_DMA_SCHEME } from '../../../../app/types/market-scheme.js';
import {
  GLOBE_US_MARKET_DMA_BASE_PATH,
  globeDmaMarketShapeUrl,
  globeMarketSchemeIndexUrl,
  globeMarketSchemesIndexUrl,
  NIELSEN_DMA_PROVIDER,
} from '../../../../app/paths.js';
import { resolveLegacyMarketsDmaPath, resolveLegacyUsDmaPath } from '../../../../app/edge/legacy-compat.js';

describe('US DMA market scheme paths', () => {
  it('uses scheme-aware canonical CDN base path', () => {
    expect(US_DMA_SCHEME.basePath).toBe(GLOBE_US_MARKET_DMA_BASE_PATH);
    expect(NIELSEN_DMA_PROVIDER.basePath).toBe('country/us/market/dma');
    expect(globeMarketSchemesIndexUrl('us')).toBe('/country/us/market');
    expect(globeMarketSchemeIndexUrl('dma', 'us')).toBe('/country/us/market/dma');
    expect(globeDmaMarketShapeUrl('austin')).toBe('/country/us/market/dma/austin.json');
  });

  it('rewrites legacy flat dma paths to scheme-aware tree', () => {
    expect(resolveLegacyUsDmaPath('/country/us/dma/austin')).toBe('/country/us/market/dma/austin');
    expect(resolveLegacyMarketsDmaPath('/markets/dma/austin')).toBe('/country/us/market/dma/austin');
  });
});
