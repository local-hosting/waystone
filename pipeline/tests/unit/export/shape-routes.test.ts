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

describe('globe cdn shape routes', () => {
  it('registers county and zip shape routes', () => {
    expect(GLOBE_CDN_SHAPE_ROUTES.map((route) => route.kind)).toEqual(['county', 'zip', 'place', 'place', 'state-cities', 'dma-market']);
  });

  it('matches county and zip canonical paths', () => {
    expect(resolveGlobeCdnShapeCanonicalPath('/us/county/48453')).toBe('/us/county/48453');
    expect(resolveGlobeCdnShapeCanonicalPath('/us/zip/01009')).toBe('/us/zip/01009');
    expect(isGlobeCdnSingleShapePath('/markets/dma/austin')).toBe(true);
    expect(isGlobeCdnSingleShapePath('/markets/dma')).toBe(false);
    expect(isGlobeCdnSingleShapePath('/markets/dma/index')).toBe(false);
  });

  it('maps .json suffixes and state-nested county paths', () => {
    expect(resolveGlobeCdnJsonShapePath('/us/zip/01009.json')).toBe('/us/zip/01009');
    expect(resolveGlobeCdnStateCountyPath('/us/state/me/23009')).toBe('/us/county/23009');
    expect(isGlobeCdnShapeRouteKind('/us/zip/01009', 'zip')).toBe(true);
    expect(isGlobeCdnShapeRouteKind('/us/county/48453', 'county')).toBe(true);
  });

  it('maps state boundary json paths without breaking catalogs', () => {
    expect(resolveGlobeCdnStateBoundaryJsonPath('/us/state/tx.json')).toBe('/us/state/tx.json');
    expect(resolveGlobeCdnJsonShapePath('/us/state/tx.json')).toBe('/us/state/tx.json');
    expect(isGlobeCdnStateBoundaryShapePath('/us/state/tx.json')).toBe(true);
    expect(isGlobeCdnSingleShapePath('/us/state/tx')).toBe(false);
  });
  it('resolves place shard paths', () => {
    expect(resolveGlobeCdnShapeCanonicalPath('/us/place/tx/austin')).toBe('/us/place/tx/austin');
    expect(resolveGlobeCdnShapeCanonicalPath('/ca/place/qc/montreal')).toBe('/ca/place/qc/montreal');
  });

});
