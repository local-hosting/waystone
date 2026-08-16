/**
 * Globe CDN namespace indexes.
 */

import * as fs from 'fs';
import * as path from 'path';
import { writeJson } from '../fs/io.js';
import type { CountyFeature } from '../types/county-feature.js';
import type {
  GlobeCdnAssetEntry,
  GlobeCdnCatalogIndex,
  GlobeCdnIndex,
  GlobeCdnManifestV2,
  GlobeCdnMarketMeta,
  GlobeCdnNavNode,
} from '@corio-platforms/globe-static/types';
import {
  CDN_NAMESPACE,
  GLOBE_DEFAULT_COUNTRY,
  globeAdminCitiesIndexUrl,
  globeAdminStateCitiesIndexUrl,
  globeStateCitiesBulkUrl,
  globeStateCitiesCatalogUrl,
  globeAdminStateIndexUrl,
  globeAdminStatesIndexUrl,
  globeAdminZipIndexUrl,
  globeCityUrl,
  globeCountryRelPath,
  globeCountryUrl,
  globeDmaMarketShapeUrl,
  globeMarketsIndexUrl,
  globeMarketsRelPath,
  globeMarketIndexUrl,
  globeMarketRelPath,
  globeProviderRelPath,
  globeCellIndexUrl,
  globeVenuesIndexUrl,
  NIELSEN_DMA_PROVIDER,
} from '@corio-platforms/globe-static/paths/node';
import { readDmaRegionMap } from '../georef/dma-region.js';
import { buildStateIndexesFromCounties } from './states-index.js';
import type { StatePlaceCatalog } from './export-census-places.js';

export const GLOBE_CDN_NAMESPACE = CDN_NAMESPACE;

export function readGlobeMarketMeta(sourceDir: string): GlobeCdnMarketMeta[] {
  return fs
    .readdirSync(sourceDir)
    .filter((name) => name.endsWith('.json') && name !== 'index.json')
    .map((name) => {
      const filePath = path.join(sourceDir, name);
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
        slug?: string;
        name?: string;
      };
      const slug = (raw.slug ?? name.replace(/\.json$/i, '')).toLowerCase();
      return { slug, name: raw.name ?? slug };
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

function writeCatalogIndex(
  destRoot: string,
  relPath: string,
  label: string,
  entries: GlobeCdnCatalogIndex['entries']
): void {
  const index: GlobeCdnCatalogIndex = {
    version: 1,
    label,
    count: entries.length,
    entries: entries.sort((a, b) => a.slug.localeCompare(b.slug)),
  };
  writeJson(path.join(destRoot, `${relPath}.json`), index);
}

export function writeGlobeNamespaceIndexes(options: {
  destRoot: string;
  assets: GlobeCdnAssetEntry[];
  countiesFeatures: CountyFeature[];
  zipCodes?: string[];
  venueBrandSlugs?: string[];
  includeH3?: boolean;
  cityStateCatalogs?: StatePlaceCatalog[];
  includeMarkets?: boolean;
  dmaMarketSlugs?: string[];
}): void {
  const {
    destRoot,
    assets,
    countiesFeatures,
    zipCodes = [],
    venueBrandSlugs = [],
    includeH3 = false,
    cityStateCatalogs = [],
    includeMarkets = false,
    dmaMarketSlugs = [],
  } = options;
  const country = GLOBE_DEFAULT_COUNTRY;
  const countryChildren: GlobeCdnIndex['children'] = [
    {
      id: 'county',
      label: 'Counties',
      url: globeCountryUrl(country, 'county'),
      index: globeCountryUrl(country, 'county'),
      description: 'FIPS county shapes by state',
    },
    {
      id: 'state',
      label: 'States',
      url: globeCountryUrl(country, 'state'),
      index: globeAdminStatesIndexUrl(country),
      description: 'State list at /us/state/{code}',
    },
    {
      id: 'city',
      label: 'Cities',
      url: globeCountryUrl(country, 'city'),
      index: globeAdminCitiesIndexUrl(country),
      description: 'Places by state at /us/place/{state}/{slug} shards',
    },
    {
      id: 'zip',
      label: 'ZIP codes',
      url: globeCountryUrl(country, 'zip'),
      index: globeAdminZipIndexUrl(country),
      description: zipCodes.length ? 'ZIP ZCTA shapes' : 'Catalog pending ingest',
    },
  ];

  if (includeH3) {
    countryChildren.push({
      id: 'cell',
      label: 'H3 cells',
      url: globeCellIndexUrl(country),
      index: globeCellIndexUrl(country),
      description: 'H3 cell → ZIP crosswalk (r2–r5 tiers)',
    });
  }

  if (venueBrandSlugs.length > 0) {
    countryChildren.push({
      id: 'venues',
      label: 'Venue geopoints',
      url: globeVenuesIndexUrl(country),
      index: globeVenuesIndexUrl(country),
      description: 'Public map dots by brand and geotype',
    });
  }

  if (includeMarkets && dmaMarketSlugs.length > 0) {
    countryChildren.push({
      id: 'markets',
      label: 'Markets',
      url: globeMarketsIndexUrl(country),
      index: globeMarketsIndexUrl(country),
      description: 'Nielsen DMA boundaries by market slug',
    });
  }

  const countryIndex: GlobeCdnIndex = {
    version: 1,
    title: 'United States',
    url: globeCountryUrl(country),
    children: countryChildren,
  };
  writeJson(
    path.join(destRoot, globeCountryRelPath(country, 'index.json')),
    countryIndex
  );

  const { statesIndex, stateDetails } = buildStateIndexesFromCounties(countiesFeatures, country);

  writeJson(path.join(destRoot, globeCountryRelPath(country, 'county', 'index.json')), {
    version: 1,
    title: 'Counties',
    url: globeCountryUrl(country, 'county'),
    count: statesIndex.count,
    states: statesIndex.states,
  } satisfies GlobeCdnIndex & { count: number; states: typeof statesIndex.states });
  writeJson(
    path.join(destRoot, globeCountryRelPath(country, 'state', 'index.json')),
    statesIndex
  );
  for (const detail of stateDetails) {
    writeJson(
      path.join(
        destRoot,
        globeCountryRelPath(country, 'state', detail.state, 'index.json')
      ),
      detail
    );
  }

  const cityCatalogByState = new Map(
    cityStateCatalogs.map((catalog) => [catalog.state.toLowerCase(), catalog])
  );
  const totalCityCount = cityStateCatalogs.reduce((sum, catalog) => sum + catalog.featureCount, 0);

  writeJson(path.join(destRoot, globeCountryRelPath(country, 'city', 'index.json')), {
    version: 1,
    label: 'Cities',
    count: totalCityCount,
    states: statesIndex.states.map((state) => {
      const catalog = cityCatalogByState.get(state.code);
      return {
        code: state.code,
        name: state.name,
        url: globeAdminStateIndexUrl(state.code, country),
        index: globeStateCitiesCatalogUrl(state.code, country),
        geometry: globeStateCitiesBulkUrl(state.code, country),
        placeCount: catalog?.featureCount ?? 0,
      };
    }),
  });
  for (const state of statesIndex.states) {
    if (cityCatalogByState.has(state.code)) continue;
    writeJson(
      path.join(
        destRoot,
        globeCountryRelPath(country, 'state', state.code, 'cities-index.json')
      ),
      {
        version: 1,
        country,
        state: state.code,
        label: `${state.name} places`,
        count: 0,
        geometry: globeStateCitiesBulkUrl(state.code, country),
        index: globeStateCitiesCatalogUrl(state.code, country),
        entries: [],
      }
    );
  }

  if (zipCodes.length > 0) {
    writeCatalogIndex(
      destRoot,
      globeCountryRelPath(country, 'zip', 'index'),
      'ZIP codes',
      zipCodes.map((zip) => ({
        slug: zip,
        url: globeCountryUrl(country, 'zip', zip),
      }))
    );
  }

  if (includeMarkets && dmaMarketSlugs.length > 0) {
    writeJson(path.join(destRoot, globeMarketsRelPath('index.json')), {
      version: 1,
      title: 'Markets',
      url: globeMarketsIndexUrl(country),
      providers: [
        {
          id: NIELSEN_DMA_PROVIDER.id,
          label: NIELSEN_DMA_PROVIDER.label,
          url: globeMarketIndexUrl(NIELSEN_DMA_PROVIDER, country),
          index: `${globeMarketIndexUrl(NIELSEN_DMA_PROVIDER, country)}.json`,
        },
      ],
    } satisfies GlobeCdnIndex & {
      providers: { id: string; label: string; url: string; index: string }[];
    });
    let dmaRegionMap: Record<string, string> = {};
    try {
      dmaRegionMap = readDmaRegionMap();
    } catch {
      dmaRegionMap = {};
    }
    writeCatalogIndex(
      destRoot,
      globeProviderRelPath(NIELSEN_DMA_PROVIDER, 'index'),
      'DMA markets',
      dmaMarketSlugs.map((slug) => ({
        slug,
        url: globeDmaMarketShapeUrl(slug, country),
        region: dmaRegionMap[slug],
      }))
    );
  }

}


export function buildGlobeRootManifest(
  assets: GlobeCdnAssetEntry[],
  builtAt: string,
  providers: GlobeCdnManifestV2['providers'] = [],
  options: { includeVenues?: boolean; includeMarkets?: boolean } = {}
): GlobeCdnManifestV2 {
  const country = GLOBE_DEFAULT_COUNTRY;
  const includeMarkets = options.includeMarkets ?? false;
  const manifestProviders =
    providers.length > 0
      ? providers
      : includeMarkets
        ? [NIELSEN_DMA_PROVIDER]
        : [];
  const children: GlobeCdnNavNode[] = [
    {
      id: country,
      label: 'United States',
      url: globeCountryUrl(country),
      index: globeCountryUrl(country),
      description: includeMarkets
        ? 'County, state, ZIP shapes, H3 crosswalk, and DMA regions'
        : 'County, state, ZIP shapes, and H3 crosswalk',
    },
  ];

  return {
    version: 2,
    packageId: 'globe',
    builtAt,
    namespace: CDN_NAMESPACE,
    browseIndex: globeCountryUrl(country),
    defaultCountry: country,
    providers: manifestProviders,
    children,
    assetCount: assets.length,
    totalBytes: assets.reduce((sum, a) => sum + a.bytes, 0),
    assets,
  };
}

/** @deprecated Use globeMarketUrl */
export function globeLayerUrl(_layer: string, slug: string): string {
  return globeMarketUrl(NIELSEN_DMA_PROVIDER, slug);
}

/** @deprecated Use globeCountryRelPath / globeMarketRelPath */
export function globeLayerRelPath(_layer: string, slug: string): string {
  return globeMarketRelPath(NIELSEN_DMA_PROVIDER, slug);
}

export function globeLayerIndexUrl(_layer: string): string {
  return globeMarketIndexUrl(NIELSEN_DMA_PROVIDER);
}
