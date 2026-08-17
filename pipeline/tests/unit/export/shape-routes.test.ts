import { describe, expect, it } from 'vitest';
import {
  GLOBE_CDN_SHAPE_ROUTES,
  isGlobeCdnSingleShapePath,
  isGlobeCdnShapeRouteKind,
  resolveGlobeCdnJsonShapePath,
  resolveGlobeCdnShapeCanonicalPath,
  resolveGlobeCdnStateCountyPath,
  resolveGlobeCdnStateBoundaryJsonPath,
  isGlobeCdnStateBoundaryShapePath,
} from '../../../../host/edge/index.js';

describe('globe dist shape routes', () => {
  it('registers county and zip shape routes', () => {
    expect(GLOBE_CDN_SHAPE_ROUTES.map((route) => route.kind)).toEqual([
      'county',
      'zip',
      'city-shape',
      'city-shape',
      'state-cities',
      'dma-market',
      'cell-crosswalk',
    ]);
  });

  it('matches county and zip canonical paths', () => {
    expect(resolveGlobeCdnShapeCanonicalPath('/us/county/48453')).toBe('/country/us/county/48453');
    expect(resolveGlobeCdnShapeCanonicalPath('/us/zip/01009')).toBe('/country/us/zip/01009');
    expect(isGlobeCdnSingleShapePath('/markets/dma/austin')).toBe(true);
    expect(isGlobeCdnSingleShapePath('/markets/dma')).toBe(false);
    expect(isGlobeCdnSingleShapePath('/markets/dma/index')).toBe(false);
  });

  it('maps .json suffixes and state-nested county paths', () => {
    expect(resolveGlobeCdnJsonShapePath('/us/zip/01009.json')).toBe('/us/zip/01009');
    expect(resolveGlobeCdnStateCountyPath('/us/state/me/23009')).toBe('/country/us/county/23009');
    expect(isGlobeCdnShapeRouteKind('/country/us/zip/01009', 'zip')).toBe(true);
    expect(isGlobeCdnShapeRouteKind('/country/us/county/48453', 'county')).toBe(true);
  });

  it('maps state boundary json paths without breaking catalogs', () => {
    expect(resolveGlobeCdnStateBoundaryJsonPath('/country/us/state/tx.json')).toBe(
      '/country/us/state/tx.json'
    );
    expect(resolveGlobeCdnJsonShapePath('/country/us/state/tx.json')).toBe('/country/us/state/tx.json');
    expect(isGlobeCdnStateBoundaryShapePath('/country/us/state/tx.json')).toBe(true);
    expect(isGlobeCdnSingleShapePath('/country/us/state/tx')).toBe(false);
  });

  it('resolves place shard paths to strict KV canonical URLs', () => {
    expect(resolveGlobeCdnShapeCanonicalPath('/us/place/tx/austin')).toBe(
      '/country/us/state/tx/city/austin'
    );
    expect(resolveGlobeCdnShapeCanonicalPath('/ca/place/qc/montreal')).toBe(
      '/country/ca/province/qc/city/montreal'
    );
    expect(resolveGlobeCdnShapeCanonicalPath('/country/us/state/tx/city/austin')).toBe(
      '/country/us/state/tx/city/austin'
    );
  });
});
