import { describe, expect, it } from 'vitest';
import {
  FW_SHAPES_SHAPE_ROUTES,
  isShapesCdnSingleShapePath,
  isShapesCdnShapeRouteKind,
  resolveShapesCdnJsonShapePath,
  resolveShapesCdnShapeCanonicalPath,
  resolveShapesCdnStateCountyPath,
  resolveShapesCdnStateBoundaryJsonPath,
  isShapesCdnStateBoundaryShapePath,
} from '../../../../host/edge/index.js';

describe('globe dist shape routes', () => {
  it('registers county and zip shape routes', () => {
    expect(FW_SHAPES_SHAPE_ROUTES.map((route) => route.kind)).toEqual([
      'county',
      'zip',
      'city-shape',
      'city-shape',
      'state-cities',
      'dma-market',
      'cell-crosswalk',
      'cell-bundle',
    ]);
  });

  it('matches county and zip canonical paths', () => {
    expect(resolveShapesCdnShapeCanonicalPath('/us/county/48453')).toBe('/country/us/county/48453');
    expect(resolveShapesCdnShapeCanonicalPath('/us/zip/01009')).toBe('/country/us/zip/01009');
    expect(isShapesCdnSingleShapePath('/markets/dma/austin')).toBe(true);
    expect(isShapesCdnSingleShapePath('/markets/dma')).toBe(false);
    expect(isShapesCdnSingleShapePath('/markets/dma/index')).toBe(false);
  });

  it('maps .json suffixes and state-nested county paths', () => {
    expect(resolveShapesCdnJsonShapePath('/us/zip/01009.json')).toBe('/us/zip/01009');
    expect(resolveShapesCdnStateCountyPath('/us/state/me/23009')).toBe('/country/us/county/23009');
    expect(isShapesCdnShapeRouteKind('/country/us/zip/01009', 'zip')).toBe(true);
    expect(isShapesCdnShapeRouteKind('/country/us/county/48453', 'county')).toBe(true);
  });

  it('maps state boundary json paths without breaking catalogs', () => {
    expect(resolveShapesCdnStateBoundaryJsonPath('/country/us/state/tx.json')).toBe(
      '/country/us/state/tx.json'
    );
    expect(resolveShapesCdnJsonShapePath('/country/us/state/tx.json')).toBe('/country/us/state/tx.json');
    expect(isShapesCdnStateBoundaryShapePath('/country/us/state/tx.json')).toBe(true);
    expect(isShapesCdnSingleShapePath('/country/us/state/tx')).toBe(false);
  });

  it('resolves place shard paths to strict KV canonical URLs', () => {
    expect(resolveShapesCdnShapeCanonicalPath('/us/place/tx/austin')).toBe(
      '/country/us/state/tx/city/austin'
    );
    expect(resolveShapesCdnShapeCanonicalPath('/ca/place/qc/montreal')).toBe(
      '/country/ca/province/qc/city/montreal'
    );
    expect(resolveShapesCdnShapeCanonicalPath('/country/us/state/tx/city/austin')).toBe(
      '/country/us/state/tx/city/austin'
    );
  });
  it('matches cell crosswalk and bundle json paths', () => {
    expect(isShapesCdnSingleShapePath('/cell/r3/830c06')).toBe(true);
    expect(isShapesCdnSingleShapePath('/cell/830c06')).toBe(true);
    expect(resolveShapesCdnJsonShapePath('/cell/r3/830c06.json')).toBe('/cell/r3/830c06');
    expect(resolveShapesCdnJsonShapePath('/cell/830c06.json')).toBe('/cell/830c06');
  });

});
