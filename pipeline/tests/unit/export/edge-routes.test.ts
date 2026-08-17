import { describe, expect, it } from 'vitest';
import {
  buildGlobeCdnEdgeRoutes,
  resolveGlobeCdnPath,
  resolveGlobeCdnShortAliasPath,
} from '../../../../host/edge/index.js';

describe('globe dist edge routes', () => {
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

  it('maps extensionless strict-KV browse paths to json indexes', () => {
    expect(resolveGlobeCdnPath('/', routes)).toBe('/index.json');
    expect(resolveGlobeCdnPath('/country/us', routes)).toBe('/us/index.json');
    expect(resolveGlobeCdnPath('/country/us/layer/state', routes)).toBe('/us/state/index.json');
    expect(resolveGlobeCdnPath('/country/us/layer/county', routes)).toBe('/us/county/index.json');
    expect(resolveGlobeCdnPath('/country/us/layer/city', routes)).toBe('/us/city/index.json');
    expect(resolveGlobeCdnPath('/country/us/layer/zip', routes)).toBe('/us/zip/index.json');
    expect(resolveGlobeCdnPath('/country/us/state/tx', routes)).toBe('/us/state/tx/index.json');
    expect(resolveGlobeCdnPath('/country/us/state/tx/city', routes)).toBe(
      '/us/state/tx/city/index.json'
    );
    expect(resolveGlobeCdnPath('/country/us/state/tx/county', routes)).toBe(
      '/us/state/tx/county/index.json'
    );
    expect(resolveGlobeCdnPath('/country/us/state/tx/zip', routes)).toBe(
      '/us/state/tx/zip/index.json'
    );
    expect(resolveGlobeCdnPath('/country/ca', routes)).toBe('/ca/index.json');
    expect(resolveGlobeCdnPath('/country/ca/layer/province', routes)).toBe('/ca/province/index.json');
    expect(resolveGlobeCdnPath('/country/ca/layer/territory', routes)).toBe('/ca/territory/index.json');
    expect(resolveGlobeCdnPath('/country/ca/layer/city', routes)).toBe('/ca/city/index.json');
    expect(resolveGlobeCdnPath('/country/ca/province/qc/city', routes)).toBe(
      '/ca/province/qc/city/index.json'
    );
    expect(resolveGlobeCdnPath('/markets/dma/regions', routes)).toBeNull();
  });

  it('maps legacy browse paths via logical dist resolution', () => {
    expect(resolveGlobeCdnPath('/us', routes)).toBe('/us/index.json');
    expect(resolveGlobeCdnPath('/us/state/tx/city', routes)).toBe('/us/state/tx/city/index.json');
    expect(resolveGlobeCdnPath('/ca/city/qc', routes)).toBe('/ca/province/qc/city/index.json');
  });

  it('maps singular shortcut paths to canonical browse paths', () => {
    expect(resolveGlobeCdnShortAliasPath('/state/tx')).toBe('/country/us/state/tx');
    expect(resolveGlobeCdnShortAliasPath('/county/06037')).toBe('/country/us/county/06037');
    expect(resolveGlobeCdnShortAliasPath('/city/ca/los-angeles')).toBe(
      '/country/us/state/ca/city/los-angeles'
    );
    expect(resolveGlobeCdnShortAliasPath('/zip/00610')).toBe('/country/us/zip/00610');
    expect(resolveGlobeCdnShortAliasPath('/zipcode/00610')).toBe('/country/us/zip/00610');
  });
});
