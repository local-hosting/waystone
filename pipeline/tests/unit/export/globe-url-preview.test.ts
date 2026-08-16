import { describe, expect, it } from 'vitest';
import { buildGlobeCdnUrlPreview } from '../../../host/export/globe-url-preview.js';
import type { GlobeCdnManifestV2 } from '../../../../host/types/globe-cdn.js';

function sampleManifest(): GlobeCdnManifestV2 {
  return {
    version: 2,
    packageId: 'globe',
    builtAt: '2026-06-06T00:00:00.000Z',
    namespace: '/',
    browseIndex: '/us',
    defaultCountry: 'us',
    providers: [],
    assetCount: 1,
    totalBytes: 100,
    assets: [
      {
        kind: 'counties',
        country: 'us',
        slug: 'all',
        url: '/us/indexes/counties.json',
        bytes: 100,
      },
    ],
  };
}

describe('globe cdn url preview', () => {
  it('lists catalogs and shape urls', () => {
    const preview = buildGlobeCdnUrlPreview({
      manifest: sampleManifest(),
      countyFips: ['48453', '48113'],
      stateCodes: ['tx'],
      zipCodes: ['78701', '75201'],
    });

    expect(preview.totalUrls).toBeGreaterThan(10);
    expect(preview.groups.find((group) => group.id === 'county-shapes')?.urls).toEqual([
      '/us/county/48113',
      '/us/county/48453',
    ]);
    expect(preview.groups.find((group) => group.id === 'zip-shapes')?.pattern).toBe('/us/zip/{zip}');
    expect(preview.shortcuts.some((rule) => rule.source === '/zip/:zip')).toBe(true);
    expect(preview.shortcuts.length).toBeGreaterThan(0);
  });
});
