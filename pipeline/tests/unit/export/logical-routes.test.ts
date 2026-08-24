import { describe, expect, it } from 'vitest';
import {
  buildGlobeKvPath,
  buildGlobeLogicalBrowsePath,
  parseGlobeLogicalRoute,
  resolveGlobeLogicalBrowseTrail,
  canonicalizeGlobeBrowsePath,
  resolveGlobeLogicalCanonicalPath,
  resolveGlobeLogicalParentBrowsePath,
  resolveGlobeLogicalStoragePath,
  resolveGlobeLogicalDistPath,
  splitGlobeKvPairs,
} from '../../../../host/edge/logical-routes.js';
import { resolveShapesCdnShapeStoragePath } from '../../../../host/edge/shape-routes.js';

describe('globe logical routes', () => {
  it('treats country as the first KV pair', () => {
    expect(splitGlobeKvPairs('/country/us')).toEqual([{ key: 'country', value: 'us' }]);
    expect(buildGlobeKvPath('country', 'us', 'layer', 'city')).toBe('/country/us/layer/city');
  });

  it('parses strict KV city shapes as division-layer-shape', () => {
    expect(parseGlobeLogicalRoute('/country/us/state/ar/city/alexander')).toEqual({
      kind: 'division-layer-shape',
      country: 'us',
      divisionKind: 'state',
      divisionCode: 'ar',
      layer: 'city',
      slug: 'alexander',
    });
    expect(parseGlobeLogicalRoute('/country/ca/province/nl/city/admirals-beach')).toMatchObject({
      kind: 'division-layer-shape',
      country: 'ca',
      divisionKind: 'province',
      divisionCode: 'nl',
      layer: 'city',
      slug: 'admirals-beach',
    });
  });

  it('parses national layer shapes by layer key', () => {
    expect(parseGlobeLogicalRoute('/country/us/county/01001')).toEqual({
      kind: 'layer-shape',
      country: 'us',
      layer: 'county',
      id: '01001',
    });
    expect(parseGlobeLogicalRoute('/country/us/zip/06001')).toEqual({
      kind: 'layer-shape',
      country: 'us',
      layer: 'zip',
      id: '06001',
    });
  });

  it('canonicalizes legacy and malformed browse paths', () => {
    expect(canonicalizeGlobeBrowsePath('/us')).toBe('/country/us');
    expect(canonicalizeGlobeBrowsePath('/country/ca/province/qc/city/montreal')).toBe(
      '/country/ca/province/qc/city/montreal'
    );
  });

  it('normalizes legacy paths to strict KV canonical paths', () => {
    expect(resolveGlobeLogicalCanonicalPath('/country/us/state/ar/city/alexander')).toBe(
      '/country/us/state/ar/city/alexander'
    );
    expect(resolveGlobeLogicalCanonicalPath('/country/us/state/ar/city/alexander')).toBe(
      '/country/us/state/ar/city/alexander'
    );
    expect(resolveGlobeLogicalCanonicalPath('/ca/place/nl/admirals-beach')).toBe(
      '/country/ca/province/nl/city/admirals-beach'
    );
  });

  it('maps canonical city paths to on-disk storage shards', () => {
    expect(resolveGlobeLogicalStoragePath('/country/us/state/ar/city/alexander')).toBe(
      '/country/us/state/ar/city/alexander'
    );
    expect(resolveShapesCdnShapeStoragePath('/country/us/state/ar/city/alexander')).toBe(
      '/country/us/state/ar/city/alexander'
    );
  });

  it('maps strict KV browse paths to dist catalog paths', () => {
    expect(resolveGlobeLogicalDistPath('/country/us')).toBe('/country/us/index.json');
    expect(resolveGlobeLogicalDistPath('/country/us/layer/city')).toBe('/country/us/city/index.json');
    expect(resolveGlobeLogicalDistPath('/country/us/state/ar/city')).toBe(
      '/country/us/state/ar/city/index.json'
    );
    expect(resolveGlobeLogicalDistPath('/country/ca/province/bc/city')).toBe(
      '/country/ca/province/bc/city/index.json'
    );
    expect(resolveGlobeLogicalDistPath('/country/ca/province/bc/city/index.json')).toBe(
      '/country/ca/province/bc/city/index.json'
    );
    expect(resolveGlobeLogicalDistPath('/country/ca/province/bc/city/index.json')).toBe(
      '/country/ca/province/bc/city/index.json'
    );
  });

  it('does not treat city catalog index shards as place shapes', () => {
    expect(parseGlobeLogicalRoute('/country/ca/province/bc/city/index.json')).toEqual({
      kind: 'division-layer-catalog',
      country: 'ca',
      divisionKind: 'province',
      divisionCode: 'bc',
      layer: 'city',
    });
    expect(parseGlobeLogicalRoute('/country/us/state/ar/city/index.json')).toEqual({
      kind: 'division-layer-catalog',
      country: 'us',
      divisionKind: 'state',
      divisionCode: 'ar',
      layer: 'city',
    });
    expect(resolveGlobeLogicalCanonicalPath('/country/ca/province/bc/city/index')).toBe(
      '/country/ca/province/bc/city'
    );
    expect(resolveShapesCdnShapeStoragePath('/country/ca/province/bc/city/index.json')).toBe(
      '/country/ca/province/bc/city/index.json'
    );
  });

  it('builds browse trails aligned with column drill-down', () => {
    expect(resolveGlobeLogicalBrowseTrail('/country/us/state/ar/city/alexander')).toEqual([
      '/',
      '/country',
      '/country/us',
      '/country/us/layer/city',
      '/country/us/state/ar/city',
    ]);
    expect(resolveGlobeLogicalBrowseTrail('/country/ca/province/nl/city')).toEqual([
      '/',
      '/country',
      '/country/ca',
      '/country/ca/layer/city',
      '/country/ca/province/nl/city',
    ]);
  });

  it('resolves parent browse paths for city shapes and catalogs', () => {
    expect(resolveGlobeLogicalParentBrowsePath('/country/us/state/ar/city/alexander')).toBe(
      '/country/us/state/ar/city'
    );
    expect(resolveGlobeLogicalParentBrowsePath('/country/ca/province/nl/city')).toBe(
      '/country/ca/layer/city'
    );
  });

  it('round-trips browse paths from logical routes', () => {
    const route = parseGlobeLogicalRoute('/country/us/state/ma/city/boston')!;
    expect(buildGlobeLogicalBrowsePath(route)).toBe('/country/us/state/ma/city/boston');
  });
});
