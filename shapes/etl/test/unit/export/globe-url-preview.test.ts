import { describe, expect, it } from 'vitest';
import { buildShapesCdnUrlPreview } from '../../../core/publish/globe-url-preview.js';
import type { GlobeAssetEntry, GlobeManifestV2 } from '../../../../app/types/globe.js';

function sampleAssets(): GlobeAssetEntry[] {
  return [
    {
      kind: 'counties',
      country: 'us',
      slug: 'all',
      url: '/country/us/indexes/counties.json',
      bytes: 100,
    },
  ];
}

function sampleManifest(): GlobeManifestV2 {
  return {
    version: 2,
    packageId: 'shapes',
    builtAt: '2026-06-06T00:00:00.000Z',
    namespace: '/',
    browseIndex: '/us',
    defaultCountry: 'us',
    providers: [],
    assetCount: 1,
    totalBytes: 100,
  };
}

describe('globe dist url preview', () => {
  it('lists catalogs and shape urls', () => {
    const preview = buildShapesCdnUrlPreview({
      manifest: sampleManifest(),
      assets: sampleAssets(),
      countyFips: ['48453', '48113'],
      stateCodes: ['tx'],
      zipCodes: ['78701', '75201'],
    });

    expect(preview.totalUrls).toBeGreaterThan(10);
    expect(preview.groups.find((group) => group.id === 'county-shapes')?.urls).toEqual([
      '/country/us/county/48113',
      '/country/us/county/48453',
    ]);
    expect(preview.groups.find((group) => group.id === 'zip-shapes')?.pattern).toBe('/country/us/zip/{zip}');
    expect(preview.shortcuts.some((rule) => rule.source === '/zip/:zip')).toBe(true);
    expect(preview.shortcuts.length).toBeGreaterThan(0);
  });
});


  it('lists canada catalogs when US is excluded', () => {
    const preview = buildShapesCdnUrlPreview({
      manifest: {
        ...sampleManifest(),
        browseIndex: '/ca',
        defaultCountry: 'ca',
        assetCount: 0,
        totalBytes: 0,
      },
      assets: [],
      scope: { includeUs: false, includeCanada: true, canadaProvinceCodes: ['qc'] },
    });

    expect(preview.groups.find((group) => group.id === 'county-catalog')).toBeUndefined();
    expect(preview.groups.find((group) => group.id === 'country')?.urls).toContain('/country/ca');
    expect(preview.groups.find((group) => group.id === 'city-catalog')?.urls).toContain('/country/ca/layer/city/index.json');
    expect(preview.shortcuts).toEqual([]);
  });
