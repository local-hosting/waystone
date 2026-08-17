import { describe, expect, it } from 'vitest';
import {
  emptyGlobeCdnEdgeRoutes,
  isGlobeCdnBrowsePath,
  prefersHtmlResponse,
  resolveGlobeCdnIndexPath,
  resolveGlobeCdnMiddlewareRewrite,
} from '../../../../host/edge/index.js';

const routes = emptyGlobeCdnEdgeRoutes();

type CountryCatalog = {
  country: 'us' | 'ca';
  layer: string;
};

const SHARED_COUNTRY_CATALOGS: CountryCatalog[] = [
  { country: 'us', layer: 'state' },
  { country: 'us', layer: 'city' },
  { country: 'ca', layer: 'province' },
  { country: 'ca', layer: 'territory' },
  { country: 'ca', layer: 'city' },
];

describe('globe cdn url symmetry (us/ca)', () => {
  for (const { country, layer } of SHARED_COUNTRY_CATALOGS) {
    const browsePath = `/${country}/${layer}`;

    it(`${browsePath} is a browse path`, () => {
      expect(isGlobeCdnBrowsePath(browsePath)).toBe(true);
    });

    it(`${browsePath} serves HTML in browsers and JSON for API clients`, () => {
      expect(prefersHtmlResponse('text/html,*/*', browsePath)).toBe(true);
      expect(prefersHtmlResponse('application/json', browsePath)).toBe(false);
      expect(
        resolveGlobeCdnMiddlewareRewrite({
          pathname: browsePath,
          routes,
          prefersHtml: true,
        })
      ).toEqual({ kind: 'view', canonicalShapePath: browsePath });
      expect(
        resolveGlobeCdnMiddlewareRewrite({
          pathname: browsePath,
          routes,
          prefersHtml: false,
        })
      ).toEqual({ kind: 'json', canonicalShapePath: `${browsePath}/index.json` });
    });

    it(`${browsePath}.json resolves to the catalog index shard`, () => {
      expect(resolveGlobeCdnIndexPath(browsePath)).toBe(`${browsePath}/index.json`);
      expect(resolveGlobeCdnIndexPath(`${browsePath}.json`)).toBe(`${browsePath}/index.json`);
    });
  }

  it('uses per-admin city catalog paths for US states and Canada provinces', () => {
    const usCityCatalog = '/us/state/ma/city';
    expect(isGlobeCdnBrowsePath(usCityCatalog)).toBe(true);
    expect(resolveGlobeCdnIndexPath(usCityCatalog)).toBe(`${usCityCatalog}/index.json`);

    const caCityCatalog = '/ca/province/qc/city';
    expect(isGlobeCdnBrowsePath(caCityCatalog)).toBe(true);
    expect(resolveGlobeCdnIndexPath(caCityCatalog)).toBe(`${caCityCatalog}/index.json`);
    expect(
      resolveGlobeCdnMiddlewareRewrite({
        pathname: caCityCatalog,
        routes,
        prefersHtml: true,
      })
    ).toEqual({ kind: 'view', canonicalShapePath: caCityCatalog });
  });

  it('maps legacy /{cc}/city/{admin} shortcuts to admin city catalogs', () => {
    expect(resolveGlobeCdnIndexPath('/us/city/ma')).toBe('/us/state/ma/city/index.json');
    expect(resolveGlobeCdnIndexPath('/ca/city/qc')).toBe('/ca/province/qc/city/index.json');
  });

  it('canonicalizes deprecated cities-index shards to city/index.json', () => {
    expect(resolveGlobeCdnIndexPath('/us/state/tx/cities-index')).toBe(
      '/us/state/tx/city/index.json'
    );
    expect(resolveGlobeCdnIndexPath('/ca/province/qc/cities-index')).toBe(
      '/ca/province/qc/city/index.json'
    );
  });

  it('documents US-only layers (county, zip)', () => {
    for (const layer of ['county', 'zip'] as const) {
      const browsePath = `/us/${layer}`;
      expect(isGlobeCdnBrowsePath(browsePath)).toBe(true);
      expect(isGlobeCdnBrowsePath(`/ca/${layer}`)).toBe(false);
    }
  });
});
