import { describe, expect, it } from 'vitest';
import {
  GLOBE_CDN_VIEW_SHAPE_PATH,
  isGlobeCdnCountyShapePath,
  isGlobeCdnShapePath,
  prefersHtmlResponse,
  resolveGlobeCdnJsonShapePath,
  resolveGlobeCdnMiddlewareRewrite,
  resolveGlobeCdnShapeSrc,
  emptyGlobeCdnEdgeRoutes,
} from '../../../../host/edge/index.js';

describe('globe dist shape view', () => {
  const routes = emptyGlobeCdnEdgeRoutes();

  it('detects single-county shape paths by FIPS', () => {
    expect(isGlobeCdnCountyShapePath('/us/county/48453')).toBe(true);
    expect(isGlobeCdnCountyShapePath('/us/county/all')).toBe(false);
    expect(isGlobeCdnShapePath('/us/county/48453')).toBe(true);
    expect(isGlobeCdnShapePath('/markets/dma/austin')).toBe(true);
    expect(isGlobeCdnShapePath('/us/state/index')).toBe(false);
  });


  it('serves dma market shapes as json or map viewer', () => {
    expect(isGlobeCdnShapePath('/markets/dma/tyler-longview-lufkin-nacogdoches')).toBe(true);
    expect(
      resolveGlobeCdnMiddlewareRewrite({
        pathname: '/markets/dma/austin',
        routes,
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/markets/dma/austin' });
    expect(
      resolveGlobeCdnMiddlewareRewrite({
        pathname: '/markets/dma/austin',
        routes,
        prefersHtml: true,
      })
    ).toEqual({ kind: 'view', canonicalShapePath: '/markets/dma/austin' });
    expect(resolveGlobeCdnJsonShapePath('/markets/dma/austin.json')).toBe('/markets/dma/austin');
    expect(prefersHtmlResponse('*/*', '/markets/dma/austin')).toBe(true);
  });


  it('does not treat dma catalog index as a market shape', () => {
    expect(isGlobeCdnShapePath('/markets/dma/index')).toBe(false);
    expect(resolveGlobeCdnJsonShapePath('/markets/dma/index.json')).toBeNull();
    expect(
      resolveGlobeCdnMiddlewareRewrite({
        pathname: '/markets/dma',
        routes,
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/markets/dma/index.json' });
  });

  it('negotiates html vs json via Accept and .json suffix', () => {
    expect(prefersHtmlResponse('text/html,application/json', '/')).toBe(true);
    expect(prefersHtmlResponse('application/json', '/')).toBe(false);
    expect(prefersHtmlResponse('*/*', '/')).toBe(true);
    expect(prefersHtmlResponse('*/*', '/index.json')).toBe(false);
    expect(prefersHtmlResponse(null, '/')).toBe(true);
    expect(prefersHtmlResponse('*/*', '/us/zip/01009')).toBe(true);
    expect(prefersHtmlResponse(null, '/us/zip/01009')).toBe(true);
    expect(prefersHtmlResponse('application/json', '/us/zip/01009')).toBe(false);
    expect(prefersHtmlResponse('text/html', '/us/zip/01009.json')).toBe(false);
  });

  it('matches browse preview and json on catalog paths', () => {
    expect(
      resolveGlobeCdnMiddlewareRewrite({
        pathname: '/us/county',
        routes,
        prefersHtml: true,
      })
    ).toEqual({ kind: 'redirect', targetPath: '/country/us/layer/county' });
    expect(
      resolveGlobeCdnMiddlewareRewrite({
        pathname: '/us/county',
        routes,
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/country/us/layer/county/index.json' });
    expect(
      resolveGlobeCdnMiddlewareRewrite({
        pathname: '/us/state/tx',
        routes,
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/country/us/state/tx/index.json' });
  });

  it('rewrites html county shape requests to the geokit viewer', () => {
    const rewrite = resolveGlobeCdnMiddlewareRewrite({
      pathname: '/us/county/48453',
      routes,
      prefersHtml: true,
    });
    expect(rewrite).toEqual({
      kind: 'redirect',
      targetPath: '/country/us/county/48453',
    });
  });

  it('serves json clients county shape paths with explicit json content-type', () => {
    const rewrite = resolveGlobeCdnMiddlewareRewrite({
      pathname: '/us/county/48453',
      routes,
      prefersHtml: false,
    });
    expect(rewrite).toEqual({
      kind: 'json',
      canonicalShapePath: '/country/us/county/48453',
    });
  });

  it('maps .json county suffixes to extensionless files', () => {
    expect(resolveGlobeCdnJsonShapePath('/us/county/48453.json')).toBe('/us/county/48453');
    expect(resolveGlobeCdnJsonShapePath('/us/county/all.json')).toBeNull();
    expect(resolveGlobeCdnJsonShapePath('/us/zip/01003.json')).toBe('/us/zip/01003');
    const rewrite = resolveGlobeCdnMiddlewareRewrite({
      pathname: '/us/county/48453.json',
      routes,
      prefersHtml: false,
    });
    expect(rewrite).toEqual({ kind: 'json', canonicalShapePath: '/country/us/county/48453' });
  });

  it('rewrites html zip shape requests to the geokit viewer', () => {
    expect(isGlobeCdnShapePath('/us/zip/01003')).toBe(true);
    const rewrite = resolveGlobeCdnMiddlewareRewrite({
      pathname: '/us/zip/01003',
      routes,
      prefersHtml: true,
    });
    expect(rewrite).toEqual({
      kind: 'redirect',
      targetPath: '/country/us/zip/01003',
    });
  });

  it('serves json clients zip shape paths', () => {
    const rewrite = resolveGlobeCdnMiddlewareRewrite({
      pathname: '/us/zip/01003',
      routes,
      prefersHtml: false,
    });
    expect(rewrite).toEqual({
      kind: 'json',
      canonicalShapePath: '/country/us/zip/01003',
    });
  });

  it('resolves shape src from pathname or query', () => {
    expect(
      resolveGlobeCdnShapeSrc({ pathname: '/us/county/48453', srcParam: null })
    ).toBe('/us/county/48453');
    expect(
      resolveGlobeCdnShapeSrc({ pathname: '/us/state/me/23009', srcParam: null })
    ).toBe('/us/county/23009');
    expect(
      resolveGlobeCdnShapeSrc({
        pathname: '/us/county/48453',
        srcParam: '/us/county/48453',
      })
    ).toBe('/us/county/48453');
    expect(
      resolveGlobeCdnShapeSrc({ pathname: '/_view/shape.html', srcParam: null })
    ).toBeNull();
    expect(
      resolveGlobeCdnShapeSrc({
        pathname: '/_view/shape.html',
        srcParam: '/us/county/48453',
      })
    ).toBe('/us/county/48453');
    expect(
      resolveGlobeCdnShapeSrc({ pathname: '/us/county/48453.json', srcParam: null })
    ).toBe('/us/county/48453');
    expect(
      resolveGlobeCdnShapeSrc({ pathname: '/us/zip/01009', srcParam: null })
    ).toBe('/us/zip/01009');
  });

  it('rewrites state-nested county paths to canonical county shapes', () => {
    const rewrite = resolveGlobeCdnMiddlewareRewrite({
      pathname: '/us/state/me/23009',
      routes,
      prefersHtml: true,
    });
    expect(rewrite).toEqual({
      kind: 'redirect',
      targetPath: '/country/us/county/23009',
    });
    expect(resolveGlobeCdnJsonShapePath('/us/state/me/23009.json')).toBe('/us/county/23009');
  });

  it('uses the shared viewer path constant', () => {
    expect(GLOBE_CDN_VIEW_SHAPE_PATH).toBe('/_view/shape.html');
  });

  it('rewrites html canada subdivision browse requests to the geokit viewer', () => {
    const rewrite = resolveGlobeCdnMiddlewareRewrite({
      pathname: '/ca/city',
      routes: { legacy: [] },
      prefersHtml: true,
    });
    expect(rewrite).toEqual({
      kind: 'redirect',
      targetPath: '/country/ca/layer/city',
    });
  });

  it('redirects deprecated cities-index browse paths to canonical city catalogs', () => {
    expect(
      resolveGlobeCdnMiddlewareRewrite({
        pathname: '/ca/province/qc/cities-index',
        routes: { legacy: [] },
        prefersHtml: true,
      })
    ).toEqual({ kind: 'redirect', targetPath: '/country/ca/province/qc/city' });
    expect(
      resolveGlobeCdnMiddlewareRewrite({
        pathname: '/us/state/ca/cities-index',
        routes: { legacy: [] },
        prefersHtml: true,
      })
    ).toEqual({ kind: 'redirect', targetPath: '/country/us/state/ca/city' });
    expect(
      resolveGlobeCdnMiddlewareRewrite({
        pathname: '/ca/province/qc/cities-index',
        routes: { legacy: [] },
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/country/ca/province/qc/city/index.json' });
    expect(resolveGlobeCdnJsonShapePath('/ca/province/bc/city/index.json')).toBeNull();
    expect(
      resolveGlobeCdnMiddlewareRewrite({
        pathname: '/country/ca/province/bc/city',
        routes: { legacy: [] },
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/country/ca/province/bc/city/index.json' });
  });

  it('serves venue h3 atoms as shape HTML when browser prefers HTML', () => {
    expect(
      resolveGlobeCdnMiddlewareRewrite({
        pathname: '/us/venues/h3/850c5557fffffff.json',
        routes: { legacy: [] },
        prefersHtml: true,
      })
    ).toEqual({ kind: 'view', canonicalShapePath: '/us/venues/h3/850c5557' });
  });

  it('serves venue h3 atoms as JSON for API clients', () => {
    expect(
      resolveGlobeCdnMiddlewareRewrite({
        pathname: '/us/venues/h3/850c5557fffffff.json',
        routes: { legacy: [] },
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/us/venues/h3/850c5557' });
  });

  it('accepts compact venue h3 ids in public .json URLs', () => {
    expect(
      resolveGlobeCdnMiddlewareRewrite({
        pathname: '/us/venues/h3/850c5557.json',
        routes: { legacy: [] },
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/us/venues/h3/850c5557' });
  });
});
