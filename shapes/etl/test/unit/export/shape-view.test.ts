import { describe, expect, it } from 'vitest';
import {
  WAYSTONE_SHAPES_VIEW_SHAPE_PATH,
  isShapesCdnCountyShapePath,
  isShapesCdnShapePath,
  prefersHtmlResponse,
  resolveShapesCdnJsonShapePath,
  resolveShapesCdnMiddlewareRewrite,
  resolveShapesCdnShapeSrc,
  emptyShapesCdnEdgeRoutes,
} from '../../../../app/edge/index.js';
import { manifestAdvertisesZipStateLookup } from '../../../core/view/shape-json-panel.js';

describe('globe dist shape view', () => {
  const routes = emptyShapesCdnEdgeRoutes();

  it('requests the ZIP-state lookup only when the manifest advertises ZIP', () => {
    expect(manifestAdvertisesZipStateLookup({ children: [{ id: 'county' }, { id: 'zip' }] })).toBe(true);
    expect(manifestAdvertisesZipStateLookup({ children: [{ id: 'county' }, { id: 'state' }] })).toBe(false);
    expect(manifestAdvertisesZipStateLookup({ children: [] })).toBe(false);
    expect(manifestAdvertisesZipStateLookup(null)).toBe(false);
  });

  it('detects single-county shape paths by FIPS', () => {
    expect(isShapesCdnCountyShapePath('/us/county/48453')).toBe(true);
    expect(isShapesCdnCountyShapePath('/us/county/all')).toBe(false);
    expect(isShapesCdnShapePath('/us/county/48453')).toBe(true);
    expect(isShapesCdnShapePath('/country/us/market/dma/austin')).toBe(true);
    expect(isShapesCdnShapePath('/us/state/index')).toBe(false);
  });


  it('serves dma market shapes as json or map viewer', () => {
    expect(isShapesCdnShapePath('/country/us/market/dma/tyler-longview-lufkin-nacogdoches')).toBe(true);
    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/country/us/market/dma/austin',
        routes,
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/country/us/market/dma/austin' });
    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/country/us/market/dma/austin',
        routes,
        prefersHtml: true,
      })
    ).toEqual({ kind: 'view', canonicalShapePath: '/country/us/market/dma/austin' });
    expect(resolveShapesCdnJsonShapePath('/country/us/market/dma/austin.json')).toBe('/country/us/market/dma/austin');
    expect(prefersHtmlResponse('*/*', '/country/us/market/dma/austin')).toBe(true);
  });


  it('does not treat dma catalog index as a market shape', () => {
    expect(resolveShapesCdnJsonShapePath('/country/us/market/dma/index.json')).toBeNull();
    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/country/us/market/dma',
        routes,
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/country/us/market/dma/index.json' });
  });

  it('negotiates html vs json via Accept and .json suffix', () => {
    expect(prefersHtmlResponse('text/html,application/json', '/')).toBe(true);
    expect(prefersHtmlResponse('application/json', '/')).toBe(true);
    expect(prefersHtmlResponse('*/*', '/')).toBe(true);
    expect(prefersHtmlResponse('*/*', '/index.json')).toBe(false);
    expect(prefersHtmlResponse(null, '/')).toBe(true);
    expect(prefersHtmlResponse('*/*', '/us/zip/01009')).toBe(true);
    expect(prefersHtmlResponse(null, '/us/zip/01009')).toBe(true);
    expect(prefersHtmlResponse('application/json', '/us/zip/01009')).toBe(true);
    expect(prefersHtmlResponse('text/html', '/us/zip/01009.json')).toBe(false);
  });

  it('matches browse preview and json on catalog paths', () => {
    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/us/county',
        routes,
        prefersHtml: true,
      })
    ).toEqual({ kind: 'redirect', targetPath: '/country/us/layer/county' });
    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/us/county',
        routes,
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/country/us/layer/county/index.json' });
    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/us/state/tx',
        routes,
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/country/us/state/tx/index.json' });
  });

  it('rewrites html county shape requests to the waystone viewer', () => {
    const rewrite = resolveShapesCdnMiddlewareRewrite({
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
    const rewrite = resolveShapesCdnMiddlewareRewrite({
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
    expect(resolveShapesCdnJsonShapePath('/us/county/48453.json')).toBe('/country/us/county/48453');
    expect(resolveShapesCdnJsonShapePath('/us/county/all.json')).toBeNull();
    expect(resolveShapesCdnJsonShapePath('/us/zip/01003.json')).toBe('/country/us/zip/01003');
    const rewrite = resolveShapesCdnMiddlewareRewrite({
      pathname: '/us/county/48453.json',
      routes,
      prefersHtml: false,
    });
    expect(rewrite).toEqual({ kind: 'json', canonicalShapePath: '/country/us/county/48453' });
  });

  it('rewrites html zip shape requests to the waystone viewer', () => {
    expect(isShapesCdnShapePath('/us/zip/01003')).toBe(true);
    const rewrite = resolveShapesCdnMiddlewareRewrite({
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
    const rewrite = resolveShapesCdnMiddlewareRewrite({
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
      resolveShapesCdnShapeSrc({ pathname: '/us/county/48453', srcParam: null })
    ).toBe('/country/us/county/48453');
    expect(
      resolveShapesCdnShapeSrc({ pathname: '/us/state/me/23009', srcParam: null })
    ).toBe('/country/us/county/23009');
    expect(
      resolveShapesCdnShapeSrc({
        pathname: '/us/county/48453',
        srcParam: '/us/county/48453',
      })
    ).toBe('/country/us/county/48453');
    expect(
      resolveShapesCdnShapeSrc({ pathname: '/_view/shape.html', srcParam: null })
    ).toBeNull();
    expect(
      resolveShapesCdnShapeSrc({
        pathname: '/_view/shape.html',
        srcParam: '/us/county/48453',
      })
    ).toBe('/country/us/county/48453');
    expect(
      resolveShapesCdnShapeSrc({ pathname: '/us/county/48453.json', srcParam: null })
    ).toBe('/country/us/county/48453');
    expect(
      resolveShapesCdnShapeSrc({ pathname: '/us/zip/01009', srcParam: null })
    ).toBe('/country/us/zip/01009');
  });

  it('rewrites state-nested county paths to canonical county shapes', () => {
    const rewrite = resolveShapesCdnMiddlewareRewrite({
      pathname: '/us/state/me/23009',
      routes,
      prefersHtml: true,
    });
    expect(rewrite).toEqual({
      kind: 'redirect',
      targetPath: '/country/us/county/23009',
    });
    expect(resolveShapesCdnJsonShapePath('/us/state/me/23009.json')).toBe('/country/us/county/23009');
  });

  it('uses the shared viewer path constant', () => {
    expect(WAYSTONE_SHAPES_VIEW_SHAPE_PATH).toBe('/_view/shape.html');
  });

  it('rewrites html canada subdivision browse requests to the waystone viewer', () => {
    const rewrite = resolveShapesCdnMiddlewareRewrite({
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
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/ca/province/qc/cities-index',
        routes: { legacy: [] },
        prefersHtml: true,
      })
    ).toEqual({ kind: 'redirect', targetPath: '/country/ca/province/qc/city' });
    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/us/state/ca/cities-index',
        routes: { legacy: [] },
        prefersHtml: true,
      })
    ).toEqual({ kind: 'redirect', targetPath: '/country/us/state/ca/city' });
    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/ca/province/qc/cities-index',
        routes: { legacy: [] },
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/country/ca/province/qc/city/index.json' });
    expect(resolveShapesCdnJsonShapePath('/ca/province/bc/city/index.json')).toBeNull();
    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/country/ca/province/bc/city',
        routes: { legacy: [] },
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/country/ca/province/bc/city/index.json' });
  });

  it('serves venue h3 atoms as shape HTML when browser prefers HTML', () => {
    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/us/venues/h3/850c5557fffffff.json',
        routes: { legacy: [] },
        prefersHtml: true,
      })
    ).toEqual({ kind: 'view', canonicalShapePath: '/us/venues/h3/850c5557' });
  });

  it('serves venue h3 atoms as JSON for API clients', () => {
    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/us/venues/h3/850c5557fffffff.json',
        routes: { legacy: [] },
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/us/venues/h3/850c5557' });
  });

  it('accepts compact venue h3 ids in public .json URLs', () => {
    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/us/venues/h3/850c5557.json',
        routes: { legacy: [] },
        prefersHtml: false,
      })
    ).toEqual({ kind: 'json', canonicalShapePath: '/us/venues/h3/850c5557' });
  });
  it('redirects short crosswalk paths to tier-canonical URLs', () => {
    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/h3/8122',
        routes,
        prefersHtml: true,
      })
    ).toEqual({ kind: 'redirect', targetPath: '/h3/r1/8122' });

    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/gh/dr5reg',
        routes,
        prefersHtml: true,
      })
    ).toEqual({ kind: 'redirect', targetPath: '/gh/p6/dr5reg' });

    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/gh/dr5reg.json',
        routes,
        prefersHtml: false,
      })
    ).toEqual({ kind: 'redirect', targetPath: '/gh/p6/dr5reg.json' });

    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: '/h3/r1/8122',
        routes,
        prefersHtml: true,
      })
    ).toEqual({ kind: 'view', canonicalShapePath: '/h3/r1/8122' });
  });

});
