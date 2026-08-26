import { describe, expect, it } from 'vitest';
import {
  isShapesCdnDmaAuthEnforced,
  extractShapesCdnDmaMarketSlug,
  isShapesCdnDmaProtectedPath,
} from '../../../../src/edge/index.js';

describe('globe dist dma auth', () => {
  it('detects dma protected paths', () => {
    expect(isShapesCdnDmaProtectedPath('/country/us/dma/louisville')).toBe(true);
    expect(isShapesCdnDmaProtectedPath('/us/county/06037')).toBe(false);
    expect(extractShapesCdnDmaMarketSlug('/country/us/dma/austin')).toBe('austin');
  });

  it('does not enforce DMA auth on the CDN (public geo)', () => {
    expect(isShapesCdnDmaAuthEnforced({ FW_SHAPES_JWT_SECRET: 'secret' })).toBe(false);
    expect(isShapesCdnDmaAuthEnforced({ FW_SHAPES_DMA_AUTH: '0', FW_SHAPES_JWT_SECRET: 'secret' })).toBe(false);
    expect(isShapesCdnDmaAuthEnforced({})).toBe(false);
  });
});
