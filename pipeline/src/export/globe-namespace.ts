/**
 * Globe CDN namespace indexes.
 */

import * as fs from 'fs';
import * as path from 'path';
import { writeJson } from '../fs/io.js';
import type { CountyFeature } from '../types/county-feature.js';
import type {
  GlobeAssetEntry,
  GlobeCatalogIndex,
  GlobeIndex,
  GlobeManifestV2,
  GlobeMarketMeta,
  GlobeNavNode,
} from '../../../host/types/globe.js';
import {
  CDN_NAMESPACE,
  GLOBE_DEFAULT_COUNTRY,
  globeCanadaProvinceIndexUrl,
  globeCanadaTerritoryIndexUrl,
  globeCityLayerIndexUrl,
  globeStateCityBrowseUrl,
  globeStateCitiesBulkUrl,
  globeStateCityCatalogUrl,
  globeStateCountyCatalogUrl,
  globeStateZipCatalogUrl,
  globeStateZipBrowseUrl,
  globeZipShapeUrl,
  globeStateCitiesCatalogUrl,
  globeStateDivisionIndexUrl,
  globeStateLayerIndexUrl,
  globeZipLayerIndexUrl,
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
  globeStatesBulkUrl,
  globeVenuesIndexUrl,
  NIELSEN_DMA_PROVIDER,
} from '../../../host/paths-node.js';
import { readDmaRegionMap } from '../georef/dma-region.js';
import { buildStateIndexesFromCounties } from './states-index.js';
import type { StatePlaceCatalog } from './export-census-places.js';
import { provinceNameFromCode, canadaDivisionKind } from '../../adapters/canada/provinces.js';
import {
  buildCanadaProvinceIndexes,
  canadaCityIndexStates,
} from './canada-provinces-index.js';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { groupZipCodesByStateFromZcta } from '../census/zip-catalog.js';

export const FW_SHAPES_NAMESPACE = CDN_NAMESPACE;

export function readGlobeMarketMeta(sourceDir: string): GlobeMarketMeta[] {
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
  entries: GlobeCatalogIndex['entries']
): void {
  const index: GlobeCatalogIndex = {
    version: 1,
    label,
    count: entries.length,
    entries: entries.sort((a, b) => a.slug.localeCompare(b.slug)),
  };
  writeJson(path.join(destRoot, `${relPath}.json`), index);
}

export function writeGlobeNamespaceIndexes(options: {
  destRoot: string;
  assets: GlobeAssetEntry[];
  countiesFeatures: CountyFeature[];
  zipCodes?: string[];
  zctaSrc?: string;
  venueBrandSlugs?: string[];
  includeH3?: boolean;
  cityStateCatalogs?: StatePlaceCatalog[];
  includeMarkets?: boolean;
  dmaMarketSlugs?: string[];
  statesSrc?: string;
}): void {
  const {
    destRoot,
    assets,
    countiesFeatures,
    zipCodes = [],
    zctaSrc,
    venueBrandSlugs = [],
    includeH3 = false,
    cityStateCatalogs = [],
    includeMarkets = false,
    dmaMarketSlugs = [],
    statesSrc,
  } = options;
  const country = GLOBE_DEFAULT_COUNTRY;
  const countryChildren: GlobeIndex['children'] = [
    {
      id: 'county',
      label: 'Counties',
      url: globeCountryUrl(country, 'layer', 'county'),
      index: globeCountryUrl(country, 'layer', 'county'),
      description: 'FIPS county shapes by state',
    },
    {
      id: 'state',
      label: 'States',
      url: globeCountryUrl(country, 'layer', 'state'),
      index: globeStateLayerIndexUrl(country),
      description: 'State list at /us/state/{code}',
    },
    {
      id: 'city',
      label: 'Cities',
      url: globeCountryUrl(country, 'layer', 'city'),
      index: globeCityLayerIndexUrl(country),
      description: 'Cities by state at /us/place/{state}/{slug}',
    },
    {
      id: 'zip',
      label: 'ZIP codes',
      url: globeCountryUrl(country, 'layer', 'zip'),
      index: globeZipLayerIndexUrl(country),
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
      id: 'dma',
      label: 'DMA',
      url: globeMarketIndexUrl(NIELSEN_DMA_PROVIDER, country),
      index: globeMarketIndexUrl(NIELSEN_DMA_PROVIDER, country),
      description: 'Nielsen DMA boundaries by market slug',
    });
  }

  const countryIndex: GlobeIndex = {
    version: 1,
    title: 'United States',
    url: globeCountryUrl(country),
    geometry: globeStatesBulkUrl(country),
    children: countryChildren,
  };
  writeJson(
    path.join(destRoot, globeCountryRelPath(country, 'index.json')),
    countryIndex
  );

  const { statesIndex, stateDetails } = buildStateIndexesFromCounties(countiesFeatures, country);

  writeJson(path.join(destRoot, globeCountryRelPath(country, 'county', 'index.json')), {
    version: 1,
    title: 'Counties by state',
    url: globeCountryUrl(country, 'layer', 'county'),
    count: statesIndex.count,
    states: statesIndex.states.map((state) => ({
      ...state,
      index: globeStateCountyCatalogUrl(state.code, country),
    })),
  } satisfies GlobeIndex & { count: number; states: typeof statesIndex.states });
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
    writeJson(
      path.join(
        destRoot,
        globeCountryRelPath(country, 'state', detail.state, 'county', 'index.json')
      ),
      {
        version: 1,
        country,
        state: detail.state,
        label: `${detail.state.toUpperCase()} counties`,
        count: detail.counties.length,
        index: globeStateCountyCatalogUrl(detail.state, country),
        counties: detail.counties,
      }
    );
  }

  const cityCatalogByState = new Map(
    cityStateCatalogs.map((catalog) => [catalog.state.toLowerCase(), catalog])
  );
  const totalCityCount = cityStateCatalogs.reduce((sum, catalog) => sum + catalog.featureCount, 0);

  writeJson(path.join(destRoot, globeCountryRelPath(country, 'city', 'index.json')), {
    version: 1,
    label: 'Cities by state',
    count: totalCityCount,
    states: statesIndex.states.map((state) => {
      const catalog = cityCatalogByState.get(state.code);
      return {
        code: state.code,
        name: state.name,
        url: globeStateDivisionIndexUrl(state.code, country),
        index: globeStateCityCatalogUrl(state.code, country),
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
        globeCountryRelPath(country, 'state', state.code, 'city', 'index.json')
      ),
      {
        version: 1,
        country,
        state: state.code,
        label: `${state.name} cities`,
        count: 0,
        geometry: globeStateCitiesBulkUrl(state.code, country),
        index: globeStateCityCatalogUrl(state.code, country),
        entries: [],
      }
    );
  }

  if (zipCodes.length > 0) {
    const { byState: zipsByState, zipState } = zctaSrc
      ? groupZipCodesByStateFromZcta(zctaSrc, zipCodes, { statesSrc: options.statesSrc })
      : { byState: new Map<string, string[]>(), zipState: {} as Record<string, string> };

    if (Object.keys(zipState).length > 0) {
      writeJson(
        path.join(destRoot, globeCountryRelPath(country, 'indexes', 'zip-state.json')),
        zipState
      );
    }

    writeJson(path.join(destRoot, globeCountryRelPath(country, 'zip', 'index.json')), {
      version: 1,
      label: 'ZIP codes',
      count: zipCodes.length,
      states: statesIndex.states.map((state) => {
        const stateZips = zipsByState.get(state.code) ?? [];
        return {
          code: state.code,
          name: state.name,
          url: globeStateDivisionIndexUrl(state.code, country),
          index: globeStateZipCatalogUrl(state.code, country),
          zipCount: stateZips.length,
        };
      }),
    });

    for (const state of statesIndex.states) {
      const stateZips = zipsByState.get(state.code) ?? [];
      writeJson(
        path.join(
          destRoot,
          globeCountryRelPath(country, 'state', state.code, 'zip', 'index.json')
        ),
        {
          version: 1,
          country,
          state: state.code,
          label: `${state.name} ZIP codes`,
          count: stateZips.length,
          index: globeStateZipCatalogUrl(state.code, country),
          entries: stateZips.map((zip) => ({
            slug: zip,
            url: globeZipShapeUrl(zip, country),
          })),
        }
      );
    }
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
    } satisfies GlobeIndex & {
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


export function writeCanadaNamespaceIndexes(options: {
  destRoot: string;
  provinceCatalogs: StatePlaceCatalog[];
  provinceFeatures: Feature<Polygon | MultiPolygon>[];
}): void {
  const { destRoot, provinceCatalogs, provinceFeatures } = options;
  const country = 'ca' as const;
  const { provincesIndex, provinceDetails } = buildCanadaProvinceIndexes(
    provinceFeatures,
    provinceCatalogs,
    country
  );
  const totalCount = provinceCatalogs.reduce((sum, catalog) => sum + catalog.featureCount, 0);
  const cityStates = canadaCityIndexStates(provincesIndex, provinceCatalogs, country);
  const placeCatalogByCode = new Map(
    provinceCatalogs.map((catalog) => [catalog.state.toLowerCase(), catalog])
  );

  const countryIndex: GlobeIndex = {
    version: 1,
    title: 'Canada',
    url: globeCountryUrl(country),
    geometry: globeStatesBulkUrl(country),
    children: [
      {
        id: 'province',
        label: 'Provinces',
        url: globeCanadaProvinceIndexUrl(),
        index: globeCanadaProvinceIndexUrl(),
        description: 'Province list at /ca/province/{code}',
      },
      {
        id: 'territory',
        label: 'Territories',
        url: globeCanadaTerritoryIndexUrl(),
        index: globeCanadaTerritoryIndexUrl(),
        description: 'Territory list at /ca/territory/{code}',
      },
      {
        id: 'city',
        label: 'Cities',
        url: globeCityLayerIndexUrl(country),
        index: globeCityLayerIndexUrl(country),
        description: 'City boundaries at /country/ca/province/{code}/city/{slug}',
      },
    ],
  };
  writeJson(path.join(destRoot, globeCountryRelPath(country, 'index.json')), countryIndex);

  const provinceStates = provincesIndex.states.filter(
    (state) => canadaDivisionKind(state.code) === 'province'
  );
  const territoryStates = provincesIndex.states.filter(
    (state) => canadaDivisionKind(state.code) === 'territory'
  );

  writeJson(path.join(destRoot, globeCountryRelPath(country, 'province', 'index.json')), {
    version: 1,
    country,
    count: provinceStates.length,
    states: provinceStates,
  });
  writeJson(path.join(destRoot, globeCountryRelPath(country, 'territory', 'index.json')), {
    version: 1,
    country,
    count: territoryStates.length,
    states: territoryStates,
  });

  for (const detail of provinceDetails) {
    const kind = canadaDivisionKind(detail.state);
    const catalog = placeCatalogByCode.get(detail.state);
    const stateName =
      'name' in detail && typeof detail.name === 'string' && detail.name.trim()
        ? detail.name
        : provinceNameFromCode(detail.state);
    writeJson(
      path.join(
        destRoot,
        globeCountryRelPath(country, kind, detail.state, 'index.json')
      ),
      {
        ...detail,
        label: `${stateName} cities`,
        count: catalog?.featureCount ?? 0,
        index: globeStateCityCatalogUrl(detail.state, country),
        entries: catalog?.entries ?? [],
      }
    );
  }

  writeJson(path.join(destRoot, globeCountryRelPath(country, 'city', 'index.json')), {
    version: 1,
    label: 'Cities by province or territory',
    count: totalCount,
    states: cityStates,
  });

  for (const state of provincesIndex.states) {
    const catalog = placeCatalogByCode.get(state.code);
    const kind = canadaDivisionKind(state.code);
    writeJson(
      path.join(
        destRoot,
        globeCountryRelPath(country, kind, state.code, 'city', 'index.json')
      ),
      {
        version: 1,
        country,
        state: state.code,
        label: `${state.name} cities`,
        count: catalog?.featureCount ?? 0,
        geometry: globeStateCitiesBulkUrl(state.code, country),
        index: globeStateCityCatalogUrl(state.code, country),
        entries: catalog?.entries ?? [],
      }
    );
  }
}


export function buildGlobeRootManifest(
  assets: GlobeAssetEntry[],
  builtAt: string,
  providers: GlobeManifestV2['providers'] = [],
  options: {
    includeVenues?: boolean;
    includeMarkets?: boolean;
    includeUs?: boolean;
    includeCanada?: boolean;
    includeH3?: boolean;
  } = {}
): GlobeManifestV2 {
  const includeUs = options.includeUs ?? true;
  const includeCanada = options.includeCanada ?? false;
  const includeH3 = (options.includeH3 ?? false) && includeUs;
  const includeMarkets = (options.includeMarkets ?? false) && includeUs;
  const manifestProviders =
    providers.length > 0
      ? providers
      : includeMarkets
        ? [NIELSEN_DMA_PROVIDER]
        : [];
  const children: GlobeNavNode[] = [];

  if (includeUs) {
    children.push({
      id: 'us',
      label: 'United States',
      url: globeCountryUrl('us'),
      index: globeCountryUrl('us'),
      description: includeMarkets
        ? 'County, state, ZIP shapes, H3 crosswalk, and DMA regions'
        : 'County, state, ZIP shapes, and H3 crosswalk',
    });
  }

  if (includeCanada) {
    children.push({
      id: 'ca',
      label: 'Canada',
      url: globeCountryUrl('ca'),
      index: globeCountryUrl('ca'),
      description: 'Provinces, territories, and cities',
    });
  }

  if (includeH3) {
    children.push({
      id: 'cell',
      label: 'H3 cells',
      url: globeCellIndexUrl(),
      index: globeCellIndexUrl(),
      description: 'H3 cell → ZIP crosswalk (r1–r5 tiers)',
    });
  }

  const defaultCountry = !includeUs && includeCanada ? 'ca' : GLOBE_DEFAULT_COUNTRY;

  return {
    version: 2,
    packageId: 'globe',
    builtAt,
    namespace: CDN_NAMESPACE,
    browseIndex: globeCountryUrl(defaultCountry),
    defaultCountry,
    geometry: globeStatesBulkUrl(defaultCountry),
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
