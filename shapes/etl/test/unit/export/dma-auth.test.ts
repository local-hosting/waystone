import { describe, expect, it } from 'vitest';
import {
  isShapesCdnDmaAuthEnforced,
  extractShapesCdnDmaMarketSlug,
  isShapesCdnDmaProtectedPath,
} from '../../../../app/edge/index.js';

describe('globe dist dma auth', () => {
  it('detects dma protected paths', () => {
    expect(isShapesCdnDmaProtectedPath('/country/us/market/dma/louisville')).toBe(true);
    expect(isShapesCdnDmaProtectedPath('/us/county/06037')).toBe(false);
    expect(extractShapesCdnDmaMarketSlug('/country/us/market/dma/austin')).toBe('austin');
  });

  it('does not enforce DMA auth on the CDN (public geo)', () => {
    expect(isShapesCdnDmaAuthEnforced({ WAYSTONE_SHAPES_JWT_SECRET: 'secret' })).toBe(false);
    expect(isShapesCdnDmaAuthEnforced({ WAYSTONE_SHAPES_DMA_AUTH: '0', WAYSTONE_SHAPES_JWT_SECRET: 'secret' })).toBe(false);
    expect(isShapesCdnDmaAuthEnforced({})).toBe(false);
  });
});
