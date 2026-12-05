import * as fs from 'fs';
import * as path from 'path';
import { useTempDirCleanup } from '../../helpers/temp-dirs.js';
import { describe, expect, it, vi } from 'vitest';

import { exportShapesCdn } from '../../../core/publish/export-globe.js';
import { hasCanadaPlaceData } from '../../../core/publish/dist-build-scope.js';
import { resolveMaptilerKey } from '../../../core/view/write-view-assets.js';
import {
  globeCountiesBulkUrl,
  globeStateShapeUrl,
  globeCountryRelPath,
  globeDmaMarketShapeUrl,
  globeProviderRelPath,
  NIELSEN_DMA_PROVIDER,
} from '../../../../app/paths-node.js';


async function mockNoCensusPlacesExport(): Promise<void> {
  const censusExport = await import('../../../adapters/census/export.js');
  vi.spyOn(censusExport, 'exportCensusPlaces').mockReturnValue({
    stateCatalogs: [],
    totalPlaces: 0,
    shardCount: 0,
  });
}

function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data)}\n`, 'utf8');
}

const testRing = [
  [-97.0, 30.0],
  [-97.1, 30.0],
  [-97.1, 30.1],
  [-97.0, 30.1],
  [-97.0, 30.0],
];


function sampleStateCollection() {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [testRing] },
        properties: { stateFips: '48', stateCode: 'tx', name: 'Texas' },
      },
    ],
  };
}

function writeSampleStateShapes(usCrosswalkBuild: string): void {
  writeJson(path.join(usCrosswalkBuild, 'shapes/states/all.json'), sampleStateCollection());
}

/** Avoid reading the machine's full H3 compile tree during unit export tests. */
function emptyH3IndexRoot(tmp: string): string {
  return path.join(tmp, 'h3-index-empty');
}

function sampleCountyCollection() {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [testRing] },
        properties: { fips: '48453', countyName: 'Travis', dmaSlug: 'austin' },
      },
    ],
  };
}


describe('globe dist export', () => {
  const mkdtemp = useTempDirCleanup('globe-cdn-');


  const exportOptions = {
    skipMaptilerVerify: true as const,
    includeMarkets: false as const,
    skipGeoJsonGate: true as const,
  };

  it.skipIf(!hasCanadaPlaceData())(
    'exports Canada when US county shapes are missing',
    async () => {
      const countiesModule = await import('../../../layers/county/counties-source.js');
      vi.spyOn(countiesModule, 'tryResolveShapesCdnCountiesSrc').mockReturnValue(null);

      const tmp = mkdtemp();
      const { manifest, inventory } = await exportShapesCdn({
        usCrosswalkBuild: path.join(tmp, 'crosswalk-build'),
        destRoot: path.join(tmp, 'out'),
        countiesSrc: path.join(tmp, 'crosswalk-build/shapes/counties/all.json'),
        h3IndexBuild: emptyH3IndexRoot(tmp),
        ...exportOptions,
      });
      vi.restoreAllMocks();
      expect(manifest.defaultCountry).toBe('ca');
      expect(manifest.children?.map((child) => child.id)).toEqual(expect.arrayContaining(['country']));
    },
    30_000
  );

  it('exports counties without dma when includeMarkets is false', async () => {
    await mockNoCensusPlacesExport();
    const tmp = mkdtemp();
    const destRoot = path.join(tmp, 'out');
    const countiesSrc = path.join(tmp, 'counties/all.json');

    writeJson(countiesSrc, sampleCountyCollection());
    writeSampleStateShapes(path.join(tmp, 'crosswalk-build'));
    writeJson(path.join(tmp, 'zcta/all.json'), {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [testRing] },
          properties: { zip: '01003' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [testRing] },
          properties: { zip: '90210' },
        },
      ],
    });

    const { manifest, inventory, urlPreview } = await exportShapesCdn({
      usCrosswalkBuild: path.join(tmp, 'crosswalk-build'),
      destRoot,
      countiesSrc,
      zctaSrc: path.join(tmp, 'zcta/all.json'),
      h3IndexBuild: emptyH3IndexRoot(tmp),
      ...exportOptions,
    });

    expect(manifest.version).toBe(2);
    expect(manifest.defaultCountry).toBe('us');
    expect(manifest.providers).toEqual([]);
    expect(manifest.assetCount).toBeGreaterThan(3);
    expect(manifest.children?.map((child) => child.id)).toEqual(expect.arrayContaining(['country']));
    expect(urlPreview.totalUrls).toBeGreaterThan(0);
    const publishedIndex = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'index.json'), 'utf8')
    ) as Record<string, unknown>;
    expect(publishedIndex.assets).toBeUndefined();
    expect(fs.existsSync(path.join(destRoot, 'urls.json'))).toBe(true);
    expect(
      fs.existsSync(path.join(destRoot, globeCountryRelPath('us', 'indexes', 'counties.json')))
    ).toBe(true);
    expect(fs.existsSync(path.join(destRoot, globeCountryRelPath('us', 'county', 'all')))).toBe(
      false
    );
    expect(fs.existsSync(path.join(destRoot, globeCountryRelPath('us', 'county', '48453')))).toBe(
      true
    );
    const countyFeature = JSON.parse(
      fs.readFileSync(path.join(destRoot, globeCountryRelPath('us', 'county', '48453')), 'utf8')
    ) as { properties?: Record<string, unknown> };
    expect(countyFeature.properties).toEqual({ fips: '48453', name: 'Travis', dmaSlug: 'austin' });
    expect(fs.existsSync(path.join(destRoot, globeCountryRelPath('us', 'zip', '01003')))).toBe(
      true
    );
    expect(fs.existsSync(path.join(destRoot, globeCountryRelPath('us', 'zip', '90210')))).toBe(
      true
    );
    const zipFeature = JSON.parse(
      fs.readFileSync(path.join(destRoot, globeCountryRelPath('us', 'zip', '01003')), 'utf8')
    ) as { properties?: Record<string, unknown> };
    expect(zipFeature.properties).toEqual({ zip: '01003' });
    expect(fs.existsSync(path.join(destRoot, globeCountryRelPath('us', 'state', 'index.json')))).toBe(
      true
    );
    const countyIndex = JSON.parse(
      fs.readFileSync(path.join(destRoot, globeCountryRelPath('us', 'county', 'index.json')), 'utf8')
    ) as {
      title?: string;
      count?: number;
      children?: { label: string; url: string }[];
      states?: { code: string; name: string; countyCount: number; index: string }[];
    };
    expect(countyIndex.title).toBe('Counties by state');
    expect(countyIndex.children).toBeUndefined();
    expect(countyIndex.count).toBeGreaterThan(0);
    expect(countyIndex.states?.some((state) => state.code === 'tx' && state.countyCount > 0)).toBe(
      true
    );
    expect(countyIndex.states?.find((state) => state.code === 'tx')?.index).toBe('/country/us/state/tx/county/index.json');
    expect(fs.existsSync(path.join(destRoot, 'country/us/markets/index.json'))).toBe(false);
    expect(inventory.find((a) => a.kind === 'counties' && a.slug === 'all')?.url).toBe(
      globeCountiesBulkUrl()
    );
    expect(inventory.find((a) => a.kind === 'states' && a.slug === 'all')?.url).toBe('/country/us/indexes/states.json');
    expect(inventory.find((a) => a.kind === 'states' && a.slug === 'tx')?.url).toBe(
      globeStateShapeUrl('tx')
    );
    expect(fs.existsSync(path.join(destRoot, globeCountryRelPath('us', 'state', 'tx.json')))).toBe(true);
    expect(fs.existsSync(path.join(destRoot, '_edge/routes.json'))).toBe(true);
    expect(fs.existsSync(path.join(destRoot, '_view/shape.html'))).toBe(true);
    expect(fs.existsSync(path.join(destRoot, '_view/browse.html'))).toBe(true);
    expect(fs.existsSync(path.join(destRoot, 'index.html'))).toBe(true);
    expect(fs.existsSync(path.join(destRoot, '_view/shape.js'))).toBe(true);
    const maptilerKey = resolveMaptilerKey();
    expect(fs.existsSync(path.join(destRoot, '_view/config.json'))).toBe(Boolean(maptilerKey));
    if (maptilerKey) {
      const config = JSON.parse(
        fs.readFileSync(path.join(destRoot, '_view/config.json'), 'utf8')
      ) as { maptilerKey?: string };
      expect(config.maptilerKey).toBe(maptilerKey);
    }
  }, 30_000);



  it('throws when geojson gate fails', async () => {
    const tmp = mkdtemp();
    const countiesSrc = path.join(tmp, 'counties/all.json');

    writeJson(countiesSrc, { type: 'FeatureCollection', features: [] });

    await expect(
      exportShapesCdn({
        usCrosswalkBuild: path.join(tmp, 'crosswalk-build'),
        destRoot: path.join(tmp, 'out'),
        countiesSrc,
        h3IndexBuild: emptyH3IndexRoot(tmp),
        skipMaptilerVerify: true,
        includeMarkets: false,
      })
    ).rejects.toThrow(/geojson gate failed/i);
  });

  it('exports dma market shapes when includeMarkets is true', async () => {
    await mockNoCensusPlacesExport();
    const tmp = mkdtemp();
    const destRoot = path.join(tmp, 'out');
    const countiesSrc = path.join(tmp, 'counties/all.json');
    const usCrosswalkBuild = path.join(tmp, 'crosswalk-build');
    const nielsenDir = path.join(tmp, 'nielsen');
    const priorNielsenDir = process.env.NIELSEN_DATA_DIR;

    writeJson(countiesSrc, sampleCountyCollection());
    writeSampleStateShapes(usCrosswalkBuild);
    writeJson(path.join(nielsenDir, 'austin.json'), {
      slug: 'austin',
      name: 'Austin, TX',
      geometry: { type: 'Polygon', coordinates: [testRing] },
    });

    process.env.NIELSEN_DATA_DIR = nielsenDir;

    try {
      const { manifest, inventory } = await exportShapesCdn({
        ...exportOptions,
        usCrosswalkBuild,
        destRoot,
        countiesSrc,
        h3IndexBuild: emptyH3IndexRoot(tmp),
        includeMarkets: true,
      });

      expect(manifest.providers).toEqual([]);
      expect(inventory.some((asset) => asset.url === globeDmaMarketShapeUrl('austin'))).toBe(
        true
      );
      expect(
        fs.existsSync(path.join(destRoot, globeDmaMarketShapeUrl('austin').replace(/^\//, '')))
      ).toBe(true);
      expect(fs.existsSync(path.join(destRoot, 'country/us/market/dma/index.json'))).toBe(true);
    } finally {
      if (priorNielsenDir === undefined) {
        delete process.env.NIELSEN_DATA_DIR;
      } else {
        process.env.NIELSEN_DATA_DIR = priorNielsenDir;
      }
    }
  }, 30_000);

  it('dry-run populates manifest without writing files', async () => {
    const tmp = mkdtemp();
    const destRoot = path.join(tmp, 'out');
    const countiesSrc = path.join(tmp, 'counties/all.json');

    writeJson(countiesSrc, sampleCountyCollection());

    const { manifest, inventory, urlPreview } = await exportShapesCdn({
      usCrosswalkBuild: path.join(tmp, 'crosswalk-build'),
      destRoot,
      countiesSrc,
      h3IndexBuild: emptyH3IndexRoot(tmp),
      dryRun: true,
      ...exportOptions,
    });

    expect(manifest.assetCount).toBe(1);
    expect(urlPreview.groups.some((group) => group.id === 'county-shapes')).toBe(true);
    expect(fs.existsSync(destRoot)).toBe(false);
  }, 90000);
});
