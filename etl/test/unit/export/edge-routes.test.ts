import { describe, expect, it } from 'vitest';
import {
  resolveShapesCdnPath,
  buildShapesCdnEdgeRoutes,
  resolveShapesCdnShortAliasPath,
} from '../../../../app/edge/index.js';

describe('globe dist edge routes', () => {
  const routes = buildShapesCdnEdgeRoutes();

  it('passes through canonical shape paths', () => {
    expect(resolveShapesCdnPath('/markets/dma/austin', routes)).toBeNull();
    expect(resolveShapesCdnPath('/country/us/indexes/counties.json', routes)).toBeNull();
  });

  it('does not rewrite plural paths', () => {
    expect(resolveShapesCdnPath('/counties/all', routes)).toBeNull();
    expect(resolveShapesCdnPath('/us/counties/48453', routes)).toBe('/country/us/counties/48453');
    expect(resolveShapesCdnPath('/us/states/me/23009', routes)).toBe('/country/us/states/me/23009');
    expect(resolveShapesCdnPath('/us/counties.json', routes)).toBe('/country/us/counties.json');
  });

  it('maps venue browse index like zip', () => {
    expect(resolveShapesCdnPath('/us/venues/index', routes)).toBe('/country/us/venues/index.json');
  });

  it('maps extensionless strict-KV browse paths to json indexes', () => {
    expect(resolveShapesCdnPath('/', routes)).toBe('/index.json');
    expect(resolveShapesCdnPath('/country/us', routes)).toBe('/country/us/index.json');
    expect(resolveShapesCdnPath('/country/us/layer/state', routes)).toBe('/country/us/state/index.json');
    expect(resolveShapesCdnPath('/country/us/layer/county', routes)).toBe('/country/us/county/index.json');
    expect(resolveShapesCdnPath('/country/us/layer/city', routes)).toBe('/country/us/city/index.json');
    expect(resolveShapesCdnPath('/country/us/layer/zip', routes)).toBe('/country/us/zip/index.json');
    expect(resolveShapesCdnPath('/country/us/state/tx', routes)).toBe('/country/us/state/tx/index.json');
    expect(resolveShapesCdnPath('/country/us/state/tx/city', routes)).toBe(
      '/country/us/state/tx/city/index.json'
    );
    expect(resolveShapesCdnPath('/country/us/state/tx/county', routes)).toBe(
      '/country/us/state/tx/county/index.json'
    );
    expect(resolveShapesCdnPath('/country/us/state/tx/zip', routes)).toBe(
      '/country/us/state/tx/zip/index.json'
    );
    expect(resolveShapesCdnPath('/country/ca', routes)).toBe('/country/ca/index.json');
    expect(resolveShapesCdnPath('/country/ca/layer/province', routes)).toBe('/country/ca/province/index.json');
    expect(resolveShapesCdnPath('/country/ca/layer/territory', routes)).toBe('/country/ca/territory/index.json');
    expect(resolveShapesCdnPath('/country/ca/layer/city', routes)).toBe('/country/ca/city/index.json');
    expect(resolveShapesCdnPath('/country/ca/province/qc/city', routes)).toBe(
      '/country/ca/province/qc/city/index.json'
    );
    expect(resolveShapesCdnPath('/markets/dma/regions', routes)).toBe(
      '/country/us/market/dma/regions/index.json'
    );
  });

  it('maps legacy browse paths via logical dist resolution', () => {
    expect(resolveShapesCdnPath('/us', routes)).toBe('/country/us/index.json');
    expect(resolveShapesCdnPath('/us/state/tx/city', routes)).toBe('/country/us/state/tx/city/index.json');
    expect(resolveShapesCdnPath('/ca/city/qc', routes)).toBe('/country/ca/province/qc/city/index.json');
  });


  it('redirects legacy /geohash paths to /gh for lookups', () => {
    expect(resolveShapesCdnPath('/geohash', routes)).toBe('/gh/index.json');
    expect(resolveShapesCdnPath('/geohash.json', routes)).toBe('/gh/index.json');
    expect(resolveShapesCdnPath('/geohash/p6', routes)).toBe('/gh/p6/index.json');
    expect(resolveShapesCdnPath('/geohash/p6/index', routes)).toBe('/gh/p6/index.json');
  });

  it('redirects legacy /cell paths to /h3 for lookups', () => {
    expect(resolveShapesCdnPath('/cell', routes)).toBe('/h3/index.json');
    expect(resolveShapesCdnPath('/cell/r1', routes)).toBe('/h3/r1/index.json');
  });

  it('maps singular shortcut paths to canonical browse paths', () => {
    expect(resolveShapesCdnShortAliasPath('/state/tx')).toBe('/country/us/state/tx');
    expect(resolveShapesCdnShortAliasPath('/county/06037')).toBe('/country/us/county/06037');
    expect(resolveShapesCdnShortAliasPath('/city/ca/los-angeles')).toBe(
      '/country/us/state/ca/city/los-angeles'
    );
    expect(resolveShapesCdnShortAliasPath('/zip/00610')).toBe('/country/us/zip/00610');
    expect(resolveShapesCdnShortAliasPath('/zipcode/00610')).toBe('/country/us/zip/00610');
  });
});
