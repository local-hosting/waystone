import { describe, expect, it } from 'vitest';
import {
  WAYSTONE_SHAPES_VIEW_BROWSE_PATH,
  isShapesCdnBrowsePath,
  resolveShapesCdnBrowseJsonPath,
} from '../../../../app/edge/index.js';

describe('globe dist browse view', () => {
  it('detects browseable index paths', () => {
    expect(isShapesCdnBrowsePath('/')).toBe(true);
    expect(isShapesCdnBrowsePath('/us')).toBe(true);
    expect(isShapesCdnBrowsePath('/us/index')).toBe(true);
    expect(isShapesCdnBrowsePath('/us/state/index')).toBe(true);
    expect(isShapesCdnBrowsePath('/us/county')).toBe(true);
    expect(isShapesCdnBrowsePath('/us/indexes/counties.json')).toBe(false);
    expect(isShapesCdnBrowsePath('/us/state/ca')).toBe(true);
    expect(isShapesCdnBrowsePath('/us/state/ca/')).toBe(true);
    expect(isShapesCdnBrowsePath('/index.json')).toBe(false);
    expect(isShapesCdnBrowsePath('/us/county/48453')).toBe(false);
    expect(isShapesCdnBrowsePath('/us/state/ca/06037')).toBe(false);
    expect(isShapesCdnBrowsePath('/us/city')).toBe(true);
    expect(isShapesCdnBrowsePath('/us/city/ca')).toBe(true);
    expect(isShapesCdnBrowsePath('/us/state/ca/cities-index')).toBe(true);
    expect(isShapesCdnBrowsePath('/us/state/ma/city')).toBe(true);
    expect(isShapesCdnBrowsePath('/us/state/ma/county')).toBe(true);
    expect(isShapesCdnBrowsePath('/us/state/ma/zip')).toBe(true);
    expect(isShapesCdnBrowsePath('/ca/province')).toBe(true);
    expect(isShapesCdnBrowsePath('/ca/territory')).toBe(true);
    expect(isShapesCdnBrowsePath('/ca/city')).toBe(true);
    expect(isShapesCdnBrowsePath('/ca/province/qc/cities-index')).toBe(true);
    expect(isShapesCdnBrowsePath('/h3')).toBe(true);
    expect(isShapesCdnBrowsePath('/h3/r2')).toBe(true);
    expect(isShapesCdnBrowsePath('/h3/r5')).toBe(true);
    expect(isShapesCdnBrowsePath('/h3/r2/820c0')).toBe(false);
  });

  it('resolves browse paths to json indexes', () => {
    expect(resolveShapesCdnBrowseJsonPath('/')).toBe('/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us')).toBe('/country/us/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/state/index')).toBe('/country/us/state/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/county')).toBe('/country/us/county/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/county.json')).toBe('/country/us/county/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/state/al')).toBe('/country/us/state/al/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/city')).toBe('/country/us/city/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/city/ca')).toBe('/country/us/state/ca/city/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/state/ca/cities-index')).toBe('/country/us/state/ca/city/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/state/ma/city')).toBe('/country/us/state/ma/city/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/state/ma/county')).toBe('/country/us/state/ma/county/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/state/ma/zip')).toBe('/country/us/state/ma/zip/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/city/ma')).toBe('/country/us/state/ma/city/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/ca/province')).toBe('/country/ca/province/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/ca/province.json')).toBe('/country/ca/province/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/ca/territory')).toBe('/country/ca/territory/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/ca/city')).toBe('/country/ca/city/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/ca/province/qc/cities-index')).toBe(
      '/country/ca/province/qc/city/index.json'
    );
    expect(resolveShapesCdnBrowseJsonPath('/ca/city/qc')).toBe('/country/ca/province/qc/city/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/h3')).toBe('/h3/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/h3/r2')).toBe('/h3/r2/index.json');
  });

  it('uses the shared browse viewer path constant', () => {
    expect(WAYSTONE_SHAPES_VIEW_BROWSE_PATH).toBe('/_view/browse.html');
  });
});
