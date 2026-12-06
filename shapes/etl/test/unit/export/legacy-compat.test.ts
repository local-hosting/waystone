import { describe, expect, it } from 'vitest';
import {
  isShapesCdnLegacyCompatEnabled,
  resolveLegacyMarketsDmaPath,
  resolveLegacyUsDmaPath,
  isLegacyCellLayersDistPath,
} from '../../../../app/edge/legacy-compat.js';
import { resolveShapesCdnPath, buildShapesCdnEdgeRoutes } from '../../../../app/edge/index.js';
import {
  isShapesCdnDmaProtectedPath,
  extractShapesCdnDmaMarketSlug,
} from '../../../../app/edge/dma-auth.js';
import { resolveShapesCdnShapeStoragePath } from '../../../../app/edge/shape-routes.js';

describe('legacy compat feature flag', () => {
  const routes = buildShapesCdnEdgeRoutes();

  it('defaults to enabled', () => {
    expect(isShapesCdnLegacyCompatEnabled({})).toBe(true);
    expect(isShapesCdnLegacyCompatEnabled({ WAYSTONE_SHAPES_LEGACY_COMPAT: '1' })).toBe(true);
  });

  it('disables when WAYSTONE_SHAPES_LEGACY_COMPAT=0', () => {
    expect(isShapesCdnLegacyCompatEnabled({ WAYSTONE_SHAPES_LEGACY_COMPAT: '0' })).toBe(false);
    expect(isShapesCdnLegacyCompatEnabled({ WAYSTONE_SHAPES_LEGACY_COMPAT: 'false' })).toBe(false);
  });
});

describe('legacy compat path rewrites', () => {
  const routes = buildShapesCdnEdgeRoutes();

  it('maps flat /country/us/dma to scheme-aware market tree', () => {
    expect(resolveLegacyUsDmaPath('/country/us/dma/austin')).toBe('/country/us/market/dma/austin');
    expect(resolveLegacyUsDmaPath('/country/us/market/dma/austin')).toBeNull();
  });

  it('maps /markets/dma browse paths to canonical dma tree', () => {
    expect(resolveLegacyMarketsDmaPath('/markets/dma')).toBe('/country/us/market/dma');
    expect(resolveShapesCdnPath('/markets/dma', routes)).toBe('/country/us/market/dma/index.json');
    expect(resolveShapesCdnPath('/markets/dma/regions', routes)).toBe(
      '/country/us/market/dma/regions/index.json'
    );
    expect(resolveShapesCdnPath('/markets/dma.json', routes)).toBe('/country/us/market/dma/index.json');
  });

  it('does not rewrite /markets/dma when compat disabled', () => {
    const prev = process.env.WAYSTONE_SHAPES_LEGACY_COMPAT;
    process.env.WAYSTONE_SHAPES_LEGACY_COMPAT = '0';
    try {
      expect(resolveShapesCdnPath('/markets/dma', routes)).toBeNull();
      expect(isShapesCdnDmaProtectedPath('/markets/dma')).toBe(false);
      expect(resolveLegacyMarketsDmaPath('/markets/dma')).toBe('/country/us/market/dma');
    } finally {
      if (prev === undefined) delete process.env.WAYSTONE_SHAPES_LEGACY_COMPAT;
      else process.env.WAYSTONE_SHAPES_LEGACY_COMPAT = prev;
    }
  });

  it('keeps /cell/layers on legacy dist path', () => {
    expect(isLegacyCellLayersDistPath('/cell/layers')).toBe(true);
    expect(isLegacyCellLayersDistPath('/cell/layers/index.json')).toBe(true);
    expect(resolveShapesCdnPath('/cell/layers', routes)).toBe('/cell/layers/index.json');
    expect(resolveShapesCdnPath('/cell/layers/index.json', routes)).toBeNull();
  });

  it('protects legacy dma paths and extracts market slug', () => {
    expect(isShapesCdnDmaProtectedPath('/markets/dma')).toBe(true);
    expect(isShapesCdnDmaProtectedPath('/markets/dma/austin')).toBe(true);
    expect(extractShapesCdnDmaMarketSlug('/markets/dma/austin')).toBe('austin');
    expect(extractShapesCdnDmaMarketSlug('/markets/dma/austin.json')).toBe('austin');
  });

  it('resolves legacy cell bundle json to tier shard storage', () => {
    const storage = resolveShapesCdnShapeStoragePath('/country/us/dma/austin');
    expect(storage).toBe('/country/us/market/dma/austin.json');
    const cellBundle = resolveShapesCdnShapeStoragePath('/h3/81267');
    expect(cellBundle).toMatch(/^\/h3\/r\d+\/81267\.json$/);
  });
});
