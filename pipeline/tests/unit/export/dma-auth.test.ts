import { describe, expect, it } from 'vitest';
import {
  extractBearerToken,
  isShapesCdnDmaAuthEnforced,
  extractShapesCdnDmaMarketSlug,
  isShapesCdnDmaProtectedPath,
  mintShapesCdnIdentityJwt,
  verifyShapesCdnIdentityJwt,
} from '../../../../host/edge/index.js';

describe('globe dist dma auth', () => {
  const secret = 'test-globe-cdn-secret';

  it('detects dma protected paths', () => {
    expect(isShapesCdnDmaProtectedPath('/markets/dma/louisville')).toBe(true);
    expect(isShapesCdnDmaProtectedPath('/markets/dma/index.json')).toBe(true);
    expect(isShapesCdnDmaProtectedPath('/markets/dma.json')).toBe(true);
    expect(isShapesCdnDmaProtectedPath('/us/county/06037')).toBe(false);
    expect(extractShapesCdnDmaMarketSlug('/markets/dma/index')).toBeNull();
    expect(extractShapesCdnDmaMarketSlug('/markets/dma/austin')).toBe('austin');
  });

  it('enforces auth when secret is configured', () => {
    expect(isShapesCdnDmaAuthEnforced({ FW_SHAPES_JWT_SECRET: secret })).toBe(true);
    expect(isShapesCdnDmaAuthEnforced({ FW_SHAPES_DMA_AUTH: '0', FW_SHAPES_JWT_SECRET: secret })).toBe(false);
    expect(isShapesCdnDmaAuthEnforced({})).toBe(false);
  });

  it('extracts bearer tokens', () => {
    expect(extractBearerToken('Bearer abc.def.ghi')).toBe('abc.def.ghi');
    expect(extractBearerToken(null)).toBeNull();
  });

  it('mints and verifies HS256 identity jwt', async () => {
    const token = await mintShapesCdnIdentityJwt(secret, { sub: 'did:key:z6Mktest', dma: 'austin' });
    expect((await verifyShapesCdnIdentityJwt(token, secret)).ok).toBe(true);
    expect((await verifyShapesCdnIdentityJwt(token, 'wrong')).ok).toBe(false);
  });
});
