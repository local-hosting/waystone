import { describe, expect, it } from 'vitest';
import {
  GLOBE_CDN_VIEW_BROWSE_PATH,
  isGlobeCdnBrowsePath,
  resolveGlobeCdnBrowseJsonPath,
} from '../../../../host/edge/index.js';

describe('globe dist browse view', () => {
  it('detects browseable index paths', () => {
    expect(isGlobeCdnBrowsePath('/')).toBe(true);
    expect(isGlobeCdnBrowsePath('/us')).toBe(true);
    expect(isGlobeCdnBrowsePath('/us/index')).toBe(true);
    expect(isGlobeCdnBrowsePath('/us/state/index')).toBe(true);
    expect(isGlobeCdnBrowsePath('/us/county')).toBe(true);
    expect(isGlobeCdnBrowsePath('/us/indexes/counties.json')).toBe(false);
    expect(isGlobeCdnBrowsePath('/us/state/ca')).toBe(true);
    expect(isGlobeCdnBrowsePath('/us/state/ca/')).toBe(true);
    expect(isGlobeCdnBrowsePath('/index.json')).toBe(false);
    expect(isGlobeCdnBrowsePath('/us/county/48453')).toBe(false);
    expect(isGlobeCdnBrowsePath('/us/state/ca/06037')).toBe(false);
    expect(isGlobeCdnBrowsePath('/us/city')).toBe(true);
    expect(isGlobeCdnBrowsePath('/us/city/ca')).toBe(true);
    expect(isGlobeCdnBrowsePath('/us/state/ca/cities-index')).toBe(true);
    expect(isGlobeCdnBrowsePath('/us/state/ma/city')).toBe(true);
    expect(isGlobeCdnBrowsePath('/us/state/ma/county')).toBe(true);
    expect(isGlobeCdnBrowsePath('/us/state/ma/zip')).toBe(true);
    expect(isGlobeCdnBrowsePath('/ca/province')).toBe(true);
    expect(isGlobeCdnBrowsePath('/ca/territory')).toBe(true);
    expect(isGlobeCdnBrowsePath('/ca/city')).toBe(true);
    expect(isGlobeCdnBrowsePath('/ca/province/qc/cities-index')).toBe(true);
    expect(isGlobeCdnBrowsePath('/cell')).toBe(true);
    expect(isGlobeCdnBrowsePath('/cell/r2')).toBe(true);
    expect(isGlobeCdnBrowsePath('/cell/r5')).toBe(true);
    expect(isGlobeCdnBrowsePath('/cell/r2/820c0')).toBe(false);
  });

  it('resolves browse paths to json indexes', () => {
    expect(resolveGlobeCdnBrowseJsonPath('/')).toBe('/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us')).toBe('/us/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/state/index')).toBe('/us/state/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/county')).toBe('/us/county/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/county.json')).toBe('/us/county/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/state/al')).toBe('/us/state/al/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/city')).toBe('/us/city/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/city/ca')).toBe('/us/state/ca/city/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/state/ca/cities-index')).toBe('/us/state/ca/city/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/state/ma/city')).toBe('/us/state/ma/city/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/state/ma/county')).toBe('/us/state/ma/county/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/state/ma/zip')).toBe('/us/state/ma/zip/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/city/ma')).toBe('/us/state/ma/city/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/ca/province')).toBe('/ca/province/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/ca/province.json')).toBe('/ca/province/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/ca/territory')).toBe('/ca/territory/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/ca/city')).toBe('/ca/city/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/ca/province/qc/cities-index')).toBe(
      '/ca/province/qc/city/index.json'
    );
    expect(resolveGlobeCdnBrowseJsonPath('/ca/city/qc')).toBe('/ca/province/qc/city/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/cell')).toBe('/cell/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/cell/r2')).toBe('/cell/r2/index.json');
  });

  it('uses the shared browse viewer path constant', () => {
    expect(GLOBE_CDN_VIEW_BROWSE_PATH).toBe('/_view/browse.html');
  });
});
