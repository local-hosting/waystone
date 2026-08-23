import { describe, expect, it } from 'vitest';
import {
  buildShapesCdnEdgeRoutes,
  resolveShapesCdnPath,
  resolveShapesCdnShortAliasPath,
} from '../../../../host/edge/index.js';

describe('globe dist edge routes', () => {
  const routes = buildShapesCdnEdgeRoutes();

  it('passes through canonical shape paths', () => {
    expect(resolveShapesCdnPath('/markets/dma/austin', routes)).toBeNull();
    expect(resolveShapesCdnPath('/us/indexes/counties.json', routes)).toBeNull();
  });

  it('does not rewrite plural paths', () => {
    expect(resolveShapesCdnPath('/counties/all', routes)).toBeNull();
    expect(resolveShapesCdnPath('/us/counties/48453', routes)).toBeNull();
    expect(resolveShapesCdnPath('/us/states/me/23009', routes)).toBeNull();
    expect(resolveShapesCdnPath('/us/counties.json', routes)).toBeNull();
  });

  it('maps venue browse index like zip', () => {
    expect(resolveShapesCdnPath('/us/venues/index', routes)).toBe('/us/venues/index.json');
  });

  it('maps extensionless strict-KV browse paths to json indexes', () => {
    expect(resolveShapesCdnPath('/', routes)).toBe('/index.json');
    expect(resolveShapesCdnPath('/country/us', routes)).toBe('/us/index.json');
    expect(resolveShapesCdnPath('/country/us/layer/state', routes)).toBe('/us/state/index.json');
    expect(resolveShapesCdnPath('/country/us/layer/county', routes)).toBe('/us/county/index.json');
    expect(resolveShapesCdnPath('/country/us/layer/city', routes)).toBe('/us/city/index.json');
    expect(resolveShapesCdnPath('/country/us/layer/zip', routes)).toBe('/us/zip/index.json');
    expect(resolveShapesCdnPath('/country/us/state/tx', routes)).toBe('/us/state/tx/index.json');
    expect(resolveShapesCdnPath('/country/us/state/tx/city', routes)).toBe(
      '/us/state/tx/city/index.json'
    );
    expect(resolveShapesCdnPath('/country/us/state/tx/county', routes)).toBe(
      '/us/state/tx/county/index.json'
    );
    expect(resolveShapesCdnPath('/country/us/state/tx/zip', routes)).toBe(
      '/us/state/tx/zip/index.json'
    );
    expect(resolveShapesCdnPath('/country/ca', routes)).toBe('/ca/index.json');
    expect(resolveShapesCdnPath('/country/ca/layer/province', routes)).toBe('/ca/province/index.json');
    expect(resolveShapesCdnPath('/country/ca/layer/territory', routes)).toBe('/ca/territory/index.json');
    expect(resolveShapesCdnPath('/country/ca/layer/city', routes)).toBe('/ca/city/index.json');
    expect(resolveShapesCdnPath('/country/ca/province/qc/city', routes)).toBe(
      '/ca/province/qc/city/index.json'
    );
    expect(resolveShapesCdnPath('/markets/dma/regions', routes)).toBeNull();
  });

  it('maps legacy browse paths via logical dist resolution', () => {
    expect(resolveShapesCdnPath('/us', routes)).toBe('/us/index.json');
    expect(resolveShapesCdnPath('/us/state/tx/city', routes)).toBe('/us/state/tx/city/index.json');
    expect(resolveShapesCdnPath('/ca/city/qc', routes)).toBe('/ca/province/qc/city/index.json');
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
