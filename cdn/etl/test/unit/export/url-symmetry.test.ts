import { describe, expect, it } from 'vitest';
import {
  emptyShapesCdnEdgeRoutes,
  isShapesCdnBrowsePath,
  prefersHtmlResponse,
  resolveShapesCdnIndexPath,
  resolveShapesCdnMiddlewareRewrite,
} from '../../../../app/edge/index.js';

const routes = emptyShapesCdnEdgeRoutes();

type CountryCatalog = {
  country: 'us' | 'ca' | 'gb' | 'jp';
  layer: string;
};

const SHARED_COUNTRY_CATALOGS: CountryCatalog[] = [
  { country: 'us', layer: 'state' },
  { country: 'us', layer: 'city' },
  { country: 'ca', layer: 'province' },
  { country: 'ca', layer: 'territory' },
  { country: 'ca', layer: 'city' },
  { country: 'gb', layer: 'nation' },
  { country: 'jp', layer: 'prefecture' },
];

describe('globe dist url symmetry (us/ca/gb/jp)', () => {
  for (const { country, layer } of SHARED_COUNTRY_CATALOGS) {
    const browsePath = `/country/${country}/layer/${layer}`;
    const legacyBrowsePath = `/${country}/${layer}`;

    it(`${browsePath} is a browse path`, () => {
      expect(isShapesCdnBrowsePath(browsePath)).toBe(true);
    });

    it(`${browsePath} serves HTML for extensionless URLs (JSON uses index.json)`, () => {
      expect(prefersHtmlResponse('text/html,*/*', browsePath)).toBe(true);
      expect(prefersHtmlResponse('application/json', browsePath)).toBe(true);
      expect(
        resolveShapesCdnMiddlewareRewrite({
          pathname: browsePath,
          routes,
          prefersHtml: true,
        })
      ).toEqual({ kind: 'view', canonicalShapePath: browsePath });
      expect(
        resolveShapesCdnMiddlewareRewrite({
          pathname: browsePath,
          routes,
          prefersHtml: false,
        })
      ).toEqual({ kind: 'json', canonicalShapePath: `${browsePath}/index.json` });
    });

    it(`${browsePath}.json resolves to the catalog index shard`, () => {
      expect(resolveShapesCdnIndexPath(browsePath)).toBe(resolveShapesCdnIndexPath(legacyBrowsePath));
      expect(resolveShapesCdnIndexPath(`${browsePath}.json`)).toBe(resolveShapesCdnIndexPath(`${legacyBrowsePath}.json`));
    });

    it(`legacy ${legacyBrowsePath} redirects to strict KV`, () => {
      expect(
        resolveShapesCdnMiddlewareRewrite({
          pathname: legacyBrowsePath,
          routes,
          prefersHtml: true,
        })
      ).toEqual({ kind: 'redirect', targetPath: browsePath });
    });
  }

  it('uses per-admin city catalog paths for US states and Canada provinces', () => {
    const usCityCatalog = '/country/us/state/ma/city';
    expect(isShapesCdnBrowsePath(usCityCatalog)).toBe(true);
    expect(resolveShapesCdnIndexPath(usCityCatalog)).toBe('/country/us/state/ma/city/index.json');

    const caCityCatalog = '/country/ca/province/qc/city';
    expect(isShapesCdnBrowsePath(caCityCatalog)).toBe(true);
    expect(resolveShapesCdnIndexPath(caCityCatalog)).toBe('/country/ca/province/qc/city/index.json');
    expect(
      resolveShapesCdnMiddlewareRewrite({
        pathname: caCityCatalog,
        routes,
        prefersHtml: true,
      })
    ).toEqual({ kind: 'view', canonicalShapePath: caCityCatalog });
  });

  it('maps legacy /{cc}/city/{admin} shortcuts to admin city catalogs', () => {
    expect(resolveShapesCdnIndexPath('/us/city/ma')).toBe('/country/us/state/ma/city/index.json');
    expect(resolveShapesCdnIndexPath('/ca/city/qc')).toBe('/country/ca/province/qc/city/index.json');
  });

  it('canonicalizes deprecated cities-index shards to city/index.json', () => {
    expect(resolveShapesCdnIndexPath('/us/state/tx/cities-index')).toBe(
      '/country/us/state/tx/city/index.json'
    );
    expect(resolveShapesCdnIndexPath('/ca/province/qc/cities-index')).toBe(
      '/country/ca/province/qc/city/index.json'
    );
  });

  it('documents US-only layers (county, zip)', () => {
    for (const layer of ['county', 'zip'] as const) {
      const browsePath = `/country/us/layer/${layer}`;
      expect(isShapesCdnBrowsePath(browsePath)).toBe(true);
      expect(isShapesCdnBrowsePath(`/ca/${layer}`)).toBe(false);
      expect(isShapesCdnBrowsePath(`/country/ca/layer/${layer}`)).toBe(false);
    }
  });
});
