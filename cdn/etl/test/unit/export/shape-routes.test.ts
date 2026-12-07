import { describe, expect, it } from 'vitest';
import {
  WAYSTONE_SHAPES_SHAPE_ROUTES,
  isShapesCdnSingleShapePath,
  isShapesCdnShapeRouteKind,
  resolveShapesCdnJsonShapePath,
  resolveShapesCdnShapeStoragePath,
  resolveShapesCdnShapeCanonicalPath,
  resolveShapesCdnTierCanonicalRedirectPath,
  resolveShapesCdnStateCountyPath,
  resolveShapesCdnStateBoundaryJsonPath,
  isShapesCdnStateBoundaryShapePath,
} from '../../../../app/edge/index.js';

describe('globe dist shape routes', () => {
  it('registers county and zip shape routes', () => {
    expect(WAYSTONE_SHAPES_SHAPE_ROUTES.map((route) => route.kind)).toEqual([
      'county',
      'zip',
      'city-shape',
      'city-shape',
      'state-cities',
      'dma-market',
      'h3-crosswalk',
      'h3-crosswalk',
      'h3-crosswalk',
      'h3-crosswalk',
      'h3-bundle',
      'h3-bundle',
      'geohash-crosswalk',
      'geohash-crosswalk',
      'geohash-crosswalk',
      'geohash-crosswalk',
    ]);
  });

  it('matches county and zip canonical paths', () => {
    expect(resolveShapesCdnShapeCanonicalPath('/us/county/48453')).toBe('/country/us/county/48453');
    expect(resolveShapesCdnShapeCanonicalPath('/us/zip/01009')).toBe('/country/us/zip/01009');
    expect(isShapesCdnSingleShapePath('/country/us/market/dma/austin')).toBe(true);
  });

  it('maps .json suffixes and state-nested county paths', () => {
    expect(resolveShapesCdnJsonShapePath('/us/zip/01009.json')).toBe('/country/us/zip/01009');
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
    expect(isShapesCdnSingleShapePath('/h3/r3/830c06')).toBe(true);
    expect(isShapesCdnSingleShapePath('/h3/830c06')).toBe(true);
    expect(isShapesCdnSingleShapePath('/cell/r1/8122')).toBe(true);
    expect(resolveShapesCdnShapeCanonicalPath('/h3/r1/8122')).toBe('/h3/r1/8122');
    expect(resolveShapesCdnShapeCanonicalPath('/h3/8122')).toBe('/h3/r1/8122');
    expect(resolveShapesCdnShapeCanonicalPath('/cell/r1/8122')).toBe('/h3/r1/8122');
    expect(resolveShapesCdnJsonShapePath('/h3/r3/830c06.json')).toBe('/h3/r3/830c06');
    expect(resolveShapesCdnJsonShapePath('/h3/r1/8122.json')).toBe('/h3/r1/8122');
    expect(resolveShapesCdnShapeStoragePath('/h3/r1/8122')).toBe('/h3/r1/8122.json');
    expect(resolveShapesCdnShapeStoragePath('/h3/8122')).toBe('/h3/r1/8122.json');
    expect(resolveShapesCdnJsonShapePath('/h3/800d.json')).toBe('/h3/800d.json');
    expect(resolveShapesCdnTierCanonicalRedirectPath('/h3/8122')).toBe('/h3/r1/8122');
    expect(resolveShapesCdnTierCanonicalRedirectPath('/h3/r1/8122')).toBeNull();
  });

  it('matches geohash crosswalk json paths', () => {
    expect(isShapesCdnSingleShapePath('/gh/dr5reg')).toBe(true);
    expect(isShapesCdnSingleShapePath('/gh/p6/dr5reg')).toBe(true);
    expect(isShapesCdnSingleShapePath('/geohash/p6/dr5reg')).toBe(true);
    expect(resolveShapesCdnShapeCanonicalPath('/gh/p6/dr5reg')).toBe('/gh/p6/dr5reg');
    expect(resolveShapesCdnShapeCanonicalPath('/gh/dr5reg')).toBe('/gh/p6/dr5reg');
    expect(resolveShapesCdnJsonShapePath('/gh/p6/dr5reg.json')).toBe('/gh/p6/dr5reg');
    expect(resolveShapesCdnJsonShapePath('/gh/dr5reg.json')).toBe('/gh/p6/dr5reg');
    expect(resolveShapesCdnJsonShapePath('/geohash/p6/dr5reg.json')).toBe('/gh/p6/dr5reg');
    expect(resolveShapesCdnShapeStoragePath('/gh/p6/dr5reg')).toBe('/gh/p6/dr5reg.json');
    expect(resolveShapesCdnShapeStoragePath('/gh/dr5reg')).toBe('/gh/p6/dr5reg.json');
    expect(resolveShapesCdnShapeCanonicalPath('/geohash/dr5reg')).toBe('/gh/p6/dr5reg');
    expect(resolveShapesCdnShapeCanonicalPath('/geohash')).toBeNull();
    expect(isShapesCdnSingleShapePath('/geohash/dr5reg')).toBe(true);
    expect(resolveShapesCdnTierCanonicalRedirectPath('/gh/dr5reg')).toBe('/gh/p6/dr5reg');
    expect(resolveShapesCdnTierCanonicalRedirectPath('/gh/p6/dr5reg')).toBeNull();
    expect(resolveShapesCdnTierCanonicalRedirectPath('/gh/dr5reg.json')).toBe('/gh/p6/dr5reg.json');
  });
});
