import { describe, expect, it } from 'vitest';
import {
  extractBearerToken,
  isGlobeCdnDmaAuthEnforced,
  extractGlobeCdnDmaMarketSlug,
  isGlobeCdnDmaProtectedPath,
  mintGlobeCdnIdentityJwt,
  verifyGlobeCdnIdentityJwt,
} from '@corio-platforms/globe-static/edge';

describe('globe cdn dma auth', () => {
  const secret = 'test-globe-cdn-secret';

  it('detects dma protected paths', () => {
    expect(isGlobeCdnDmaProtectedPath('/markets/dma/louisville')).toBe(true);
    expect(isGlobeCdnDmaProtectedPath('/markets/dma/index.json')).toBe(true);
    expect(isGlobeCdnDmaProtectedPath('/markets/dma.json')).toBe(true);
    expect(isGlobeCdnDmaProtectedPath('/us/county/06037')).toBe(false);
    expect(extractGlobeCdnDmaMarketSlug('/markets/dma/index')).toBeNull();
    expect(extractGlobeCdnDmaMarketSlug('/markets/dma/austin')).toBe('austin');
  });

  it('enforces auth when secret is configured', () => {
    expect(isGlobeCdnDmaAuthEnforced({ GLOBE_CDN_JWT_SECRET: secret })).toBe(true);
    expect(isGlobeCdnDmaAuthEnforced({ GLOBE_CDN_DMA_AUTH: '0', GLOBE_CDN_JWT_SECRET: secret })).toBe(false);
    expect(isGlobeCdnDmaAuthEnforced({})).toBe(false);
  });

  it('extracts bearer tokens', () => {
    expect(extractBearerToken('Bearer abc.def.ghi')).toBe('abc.def.ghi');
    expect(extractBearerToken(null)).toBeNull();
  });

  it('mints and verifies HS256 identity jwt', async () => {
    const token = await mintGlobeCdnIdentityJwt(secret, { sub: 'did:key:z6Mktest', dma: 'austin' });
    expect((await verifyGlobeCdnIdentityJwt(token, secret)).ok).toBe(true);
    expect((await verifyGlobeCdnIdentityJwt(token, 'wrong')).ok).toBe(false);
  });
});
