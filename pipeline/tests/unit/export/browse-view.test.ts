import { describe, expect, it } from 'vitest';
import {
  FW_SHAPES_VIEW_BROWSE_PATH,
  isShapesCdnBrowsePath,
  resolveShapesCdnBrowseJsonPath,
} from '../../../../host/edge/index.js';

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
    expect(isShapesCdnBrowsePath('/cell')).toBe(true);
    expect(isShapesCdnBrowsePath('/cell/r2')).toBe(true);
    expect(isShapesCdnBrowsePath('/cell/r5')).toBe(true);
    expect(isShapesCdnBrowsePath('/cell/r2/820c0')).toBe(false);
  });

  it('resolves browse paths to json indexes', () => {
    expect(resolveShapesCdnBrowseJsonPath('/')).toBe('/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us')).toBe('/us/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/state/index')).toBe('/us/state/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/county')).toBe('/us/county/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/county.json')).toBe('/us/county/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/state/al')).toBe('/us/state/al/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/city')).toBe('/us/city/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/city/ca')).toBe('/us/state/ca/city/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/state/ca/cities-index')).toBe('/us/state/ca/city/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/state/ma/city')).toBe('/us/state/ma/city/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/state/ma/county')).toBe('/us/state/ma/county/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/state/ma/zip')).toBe('/us/state/ma/zip/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/us/city/ma')).toBe('/us/state/ma/city/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/ca/province')).toBe('/ca/province/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/ca/province.json')).toBe('/ca/province/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/ca/territory')).toBe('/ca/territory/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/ca/city')).toBe('/ca/city/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/ca/province/qc/cities-index')).toBe(
      '/ca/province/qc/city/index.json'
    );
    expect(resolveShapesCdnBrowseJsonPath('/ca/city/qc')).toBe('/ca/province/qc/city/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/cell')).toBe('/cell/index.json');
    expect(resolveShapesCdnBrowseJsonPath('/cell/r2')).toBe('/cell/r2/index.json');
  });

  it('uses the shared browse viewer path constant', () => {
    expect(FW_SHAPES_VIEW_BROWSE_PATH).toBe('/_view/browse.html');
  });
});
