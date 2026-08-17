import { describe, expect, it } from 'vitest';
import {
  buildGlobeCdnEdgeRoutes,
  resolveGlobeCdnPath,
  resolveGlobeCdnShortAliasPath,
} from '../../../../host/edge/index.js';

describe('globe cdn edge routes', () => {
  const routes = buildGlobeCdnEdgeRoutes();

  it('passes through canonical shape paths', () => {
    expect(resolveGlobeCdnPath('/markets/dma/austin', routes)).toBeNull();
    expect(resolveGlobeCdnPath('/us/indexes/counties.json', routes)).toBeNull();
  });

  it('does not rewrite plural paths', () => {
    expect(resolveGlobeCdnPath('/counties/all', routes)).toBeNull();
    expect(resolveGlobeCdnPath('/us/counties/48453', routes)).toBeNull();
    expect(resolveGlobeCdnPath('/us/states/me/23009', routes)).toBeNull();
    expect(resolveGlobeCdnPath('/us/counties.json', routes)).toBeNull();
  });

  it('maps venue browse index like zip', () => {
    expect(resolveGlobeCdnPath('/us/venues/index', routes)).toBe('/us/venues/index.json');
  });

  it('maps extensionless browse paths to json indexes', () => {
    expect(resolveGlobeCdnPath('/', routes)).toBe('/index.json');
    expect(resolveGlobeCdnPath('/us', routes)).toBe('/us/index.json');
    expect(resolveGlobeCdnPath('/us/state/index', routes)).toBe('/us/state/index.json');
    expect(resolveGlobeCdnPath('/us/county', routes)).toBe('/us/county/index.json');
    expect(resolveGlobeCdnPath('/us/state', routes)).toBe('/us/state/index.json');
    expect(resolveGlobeCdnPath('/us/zip', routes)).toBe('/us/zip/index.json');
    expect(resolveGlobeCdnPath('/us/county.json', routes)).toBe('/us/county/index.json');
    expect(resolveGlobeCdnPath('/us/state/ca', routes)).toBe('/us/state/ca/index.json');
    expect(resolveGlobeCdnPath('/us/city', routes)).toBe('/us/city/index.json');
    expect(resolveGlobeCdnPath('/us/state/tx/cities-index', routes)).toBe('/us/state/tx/city/index.json');
    expect(resolveGlobeCdnPath('/us/state/tx/city', routes)).toBe('/us/state/tx/city/index.json');
    expect(resolveGlobeCdnPath('/us/state/tx/county', routes)).toBe('/us/state/tx/county/index.json');
    expect(resolveGlobeCdnPath('/us/state/tx/zip', routes)).toBe('/us/state/tx/zip/index.json');
    expect(resolveGlobeCdnPath('/us/city/ma', routes)).toBe('/us/state/ma/city/index.json');
    expect(resolveGlobeCdnPath('/ca/province', routes)).toBe('/ca/province/index.json');
    expect(resolveGlobeCdnPath('/ca/province.json', routes)).toBe('/ca/province/index.json');
    expect(resolveGlobeCdnPath('/ca/territory', routes)).toBe('/ca/territory/index.json');
    expect(resolveGlobeCdnPath('/ca/city', routes)).toBe('/ca/city/index.json');
    expect(resolveGlobeCdnPath('/ca/province/qc/cities-index', routes)).toBe(
      '/ca/province/qc/city/index.json'
    );
    expect(resolveGlobeCdnPath('/ca/city/qc', routes)).toBe('/ca/province/qc/city/index.json');
    expect(resolveGlobeCdnPath('/markets/dma/regions', routes)).toBeNull();
  });

  it('maps singular shortcut paths to canonical browse paths', () => {
    expect(resolveGlobeCdnShortAliasPath('/state/tx')).toBe('/us/state/tx');
    expect(resolveGlobeCdnShortAliasPath('/county/06037')).toBe('/us/county/06037');
    expect(resolveGlobeCdnShortAliasPath('/city/ca/los-angeles')).toBe('/us/city/ca/los-angeles');
    expect(resolveGlobeCdnShortAliasPath('/county/ca/los-angeles')).toBe('/us/city/ca/los-angeles');
    expect(resolveGlobeCdnShortAliasPath('/zip/00610')).toBe('/us/zip/00610');
    expect(resolveGlobeCdnShortAliasPath('/zipcode/00610')).toBe('/us/zip/00610');
  });
});
