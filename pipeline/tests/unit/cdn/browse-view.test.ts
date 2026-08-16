import { describe, expect, it } from 'vitest';
import {
  GLOBE_CDN_VIEW_BROWSE_PATH,
  isGlobeCdnBrowsePath,
  resolveGlobeCdnBrowseJsonPath,
} from '@corio-platforms/globe-static/edge';

describe('globe cdn browse view', () => {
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
  });

  it('resolves browse paths to json indexes', () => {
    expect(resolveGlobeCdnBrowseJsonPath('/')).toBe('/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us')).toBe('/us/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/state/index')).toBe('/us/state/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/county')).toBe('/us/county/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/county.json')).toBe('/us/county/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/state/al')).toBe('/us/state/al/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/city')).toBe('/us/city/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/city/ca')).toBe('/us/city/ca/index.json');
    expect(resolveGlobeCdnBrowseJsonPath('/us/state/ca/cities-index')).toBe('/us/state/ca/cities-index.json');
  });

  it('uses the shared browse viewer path constant', () => {
    expect(GLOBE_CDN_VIEW_BROWSE_PATH).toBe('/_view/browse.html');
  });
});
