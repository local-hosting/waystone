/**
 * Globe CDN namespace indexes.
 */

import * as fs from 'fs';
import * as path from 'path';
import { isDestOlderThan, writeJson, writeJsonIfStale } from '../../src/fs/io.js';
import type { CountyFeature } from '../../src/types/county-feature.js';
import type {
  GlobeAssetEntry,
  GlobeCatalogIndex,
  GlobeIndex,
  GlobeManifestV2,
  GlobeMarketMeta,
  GlobeNavNode,
  GlobeStatesIndex,
} from '../../../app/types/globe.js';
import { SHAPES_CDN_PACKAGE_ID } from '../../../app/types/globe.js';
import { PLATFORM_GEOHASH_CROSSWALK_EXPORT_TIERS } from '../../src/geohash-resolution.js';
import { PLATFORM_H3_CROSSWALK_EXPORT_TIERS } from '../../src/h3-resolution.js';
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
  globeMarketIndexUrl,
  globeMarketSchemesIndexUrl,
  globeMarketSchemeIndexUrl,
  globeMarketUrl,
  globeMarketRelPath,
  globeProviderRelPath,
  globeH3IndexUrl,
  globeGeohashIndexUrl,
  globeCountryOutlineUrl,
  globeNationLayerIndexUrl,
  globeNationShapeUrl,
  globeStatesBulkUrl,
  globeVenuesIndexUrl,
  globeJapanPrefectureLayerIndexUrl,
  globeJapanPrefectureShapeUrl,
  NIELSEN_DMA_PROVIDER,
} from '../../../app/paths-node.js';
import { readDmaRegionMap } from '../../src/crosswalk/dma-region.js';
import { buildStateIndexesFromCounties } from '../../layers/state/states-index.js';
import type { StatePlaceCatalog } from '../../layers/city/export-census-places.js';
import { provinceNameFromCode, canadaDivisionKind } from '../../adapters/canada/provinces.js';
import {
  buildCanadaProvinceIndexes,
  canadaCityIndexStates,
} from '../../layers/province/canada-provinces-index.js';
import { buildUkNationIndexes } from '../../layers/nation/uk-nations-index.js';
import { buildJapanPrefectureIndexes } from '../../layers/prefecture/japan-prefectures-index.js';
import { countryTaxonomy } from '../../../src/types/country-taxonomy.js';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { groupZipCodesByStateFromZcta } from '../../src/census/zip-catalog.js';

export const WAYSTONE_SHAPES_NAMESPACE = CDN_NAMESPACE;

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
  entries: GlobeCatalogIndex['entries'],
  sourceMtimeMs?: number
): void {
  const index: GlobeCatalogIndex = {
    version: 1,
    label,
    count: entries.length,
    entries: entries.sort((a, b) => a.slug.localeCompare(b.slug)),
  };
  const filePath = path.join(destRoot, `${relPath}.json`);
  if (sourceMtimeMs != null && sourceMtimeMs > 0) {
    writeJsonIfStale(filePath, index, sourceMtimeMs);
    return;
  }
  writeJson(filePath, index);
}

export type WriteGlobeNamespaceIndexesResult = {
  preserved: boolean;
};

function writeNamespaceJson(
  filePath: string,
  data: unknown,
  sourceMtimeMs?: number
): void {
  if (sourceMtimeMs != null && sourceMtimeMs > 0) {
    writeJsonIfStale(filePath, data, sourceMtimeMs);
    return;
  }
  writeJson(filePath, data);
}

/** National cities-by-state browse index and empty per-state stubs for unexported states. */
export function writeUsCityBrowseIndexes(options: {
  destRoot: string;
  statesIndex: GlobeStatesIndex;
  cityStateCatalogs: StatePlaceCatalog[];
  catalogSourceMtimeMs?: number;
  country?: typeof GLOBE_DEFAULT_COUNTRY;
}): void {
  const { destRoot } = options;
  const country = options.country ?? GLOBE_DEFAULT_COUNTRY;
  const writeIndex = (filePath: string, data: unknown) =>
    writeNamespaceJson(filePath, data, options.catalogSourceMtimeMs);
  const cityCatalogByState = new Map(
    options.cityStateCatalogs.map((catalog) => [catalog.state.toLowerCase(), catalog])
  );
  const totalCityCount = options.cityStateCatalogs.reduce(
    (sum, catalog) => sum + catalog.featureCount,
    0
  );

  writeIndex(path.join(destRoot, globeCountryRelPath(country, 'city', 'index.json')), {
    version: 1,
    label: 'Cities by state',
    count: totalCityCount,
    states: options.statesIndex.states.map((state) => {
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

  for (const state of options.statesIndex.states) {
    if (cityCatalogByState.has(state.code)) continue;
    writeIndex(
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
}

export function writeGlobeNamespaceIndexes(options: {
  destRoot: string;
  assets: GlobeAssetEntry[];
  countiesFeatures: CountyFeature[];
  zipCodes?: string[];
  zctaSrc?: string;
  includeH3?: boolean;
  includeGeohash?: boolean;
  cityStateCatalogs?: StatePlaceCatalog[];
  includeMarkets?: boolean;
  dmaMarketSlugs?: string[];
  statesSrc?: string;
  catalogSourceMtimeMs?: number;
}): WriteGlobeNamespaceIndexesResult {
  const {
    destRoot,
    assets,
    countiesFeatures,
    zipCodes = [],
    zctaSrc,
    includeH3 = false,
    includeGeohash = false,
    cityStateCatalogs = [],
    includeMarkets = false,
    dmaMarketSlugs = [],
    statesSrc,
    catalogSourceMtimeMs = 0,
  } = options;
  const country = GLOBE_DEFAULT_COUNTRY;
  const countryIndexPath = path.join(destRoot, globeCountryRelPath(country, 'index.json'));
  const dmaCatalogPath =
    includeMarkets && dmaMarketSlugs.length > 0
      ? path.join(destRoot, `${globeProviderRelPath(NIELSEN_DMA_PROVIDER, 'index')}.json`)
      : null;
  const dmaCatalogMissing = dmaCatalogPath !== null && !fs.existsSync(dmaCatalogPath);
  if (
    catalogSourceMtimeMs > 0 &&
    fs.existsSync(countryIndexPath) &&
    !isDestOlderThan(countryIndexPath, catalogSourceMtimeMs) &&
    !dmaCatalogMissing
  ) {
    return { preserved: true };
  }
  const writeIndex = (filePath: string, data: unknown) =>
    writeNamespaceJson(filePath, data, catalogSourceMtimeMs);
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
      description: 'Cities by state at /country/us/state/{state}/city/{slug}',
    },
    {
      id: 'zip',
      label: 'ZIP codes',
      url: globeCountryUrl(country, 'layer', 'zip'),
      index: globeZipLayerIndexUrl(country),
      description: zipCodes.length ? 'ZIP ZCTA shapes' : 'Catalog pending ingest',
    },
  ];



  if (includeMarkets && dmaMarketSlugs.length > 0) {
    writeIndex(path.join(destRoot, globeCountryRelPath(country, 'market', 'index.json')), {
      version: 1,
      title: 'Markets',
      url: globeMarketSchemesIndexUrl(country),
      children: [
        {
          id: 'dma',
          label: 'Designated Market Area (Nielsen)',
          url: globeMarketSchemeIndexUrl('dma', country),
          index: globeMarketSchemeIndexUrl('dma', country),
        },
      ],
    } satisfies GlobeIndex);
    countryChildren.push({
      id: 'market',
      label: 'Market (DMA)',
      url: globeMarketIndexUrl(NIELSEN_DMA_PROVIDER, country),
      index: globeMarketIndexUrl(NIELSEN_DMA_PROVIDER, country),
      description: 'Nielsen DMA boundaries by market slug',
    });
  }

  const countryIndex: GlobeIndex = {
    version: 1,
    title: 'United States',
    url: globeCountryUrl(country),
    geometry: globeCountryOutlineUrl(country),
    children: countryChildren,
  };
  writeIndex(
    path.join(destRoot, globeCountryRelPath(country, 'index.json')),
    countryIndex
  );

  const { statesIndex, stateDetails } = buildStateIndexesFromCounties(countiesFeatures, country);

  writeIndex(path.join(destRoot, globeCountryRelPath(country, 'county', 'index.json')), {
    version: 1,
    title: 'Counties by state',
    url: globeCountryUrl(country, 'layer', 'county'),
    count: statesIndex.count,
    states: statesIndex.states.map((state) => ({
      ...state,
      index: globeStateCountyCatalogUrl(state.code, country),
    })),
  } satisfies GlobeIndex & { count: number; states: typeof statesIndex.states });
  writeIndex(
    path.join(destRoot, globeCountryRelPath(country, 'state', 'index.json')),
    statesIndex
  );
  for (const detail of stateDetails) {
    writeIndex(
      path.join(
        destRoot,
        globeCountryRelPath(country, 'state', detail.state, 'index.json')
      ),
      detail
    );
    writeIndex(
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

  writeUsCityBrowseIndexes({
    destRoot,
    statesIndex,
    cityStateCatalogs,
    catalogSourceMtimeMs,
    country,
  });

  const zctaGrouping =
    zctaSrc && fs.existsSync(zctaSrc)
      ? groupZipCodesByStateFromZcta(
          zctaSrc,
          zipCodes.length > 0 ? zipCodes : undefined,
          options.statesSrc ? { statesSrc: options.statesSrc } : undefined
        )
      : null;

  if (zctaGrouping && Object.keys(zctaGrouping.zipState).length > 0) {
    writeIndex(
      path.join(destRoot, globeCountryRelPath(country, 'indexes', 'zip-state.json')),
      zctaGrouping.zipState
    );
  }

  if (zipCodes.length > 0) {
    const zipsByState = zctaGrouping?.byState ?? new Map<string, string[]>();

    writeIndex(path.join(destRoot, globeCountryRelPath(country, 'zip', 'index.json')), {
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
      writeIndex(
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
    let dmaRegionMap: Record<string, string> = {};
    try {
      dmaRegionMap = readDmaRegionMap();
    } catch {
      dmaRegionMap = {};
    }
    writeCatalogIndex(
      destRoot,
      globeProviderRelPath(NIELSEN_DMA_PROVIDER, 'index'),
      'Market (DMA)',
      dmaMarketSlugs.map((slug) => ({
        slug,
        url: globeDmaMarketShapeUrl(slug, country),
        region: dmaRegionMap[slug],
      })),
      catalogSourceMtimeMs
    );
  }

  return { preserved: false };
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
    geometry: globeCountryOutlineUrl(country),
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




export function writeUkNamespaceIndexes(options: {
  destRoot: string;
  nationFeatures: Feature<Polygon | MultiPolygon>[];
}): void {
  const { destRoot, nationFeatures } = options;
  const country = 'gb' as const;
  const { nationsIndex, nationDetails } = buildUkNationIndexes(nationFeatures, country);
  const taxonomy = countryTaxonomy(country);

  const countryIndex: GlobeIndex = {
    version: 1,
    title: taxonomy.label,
    url: globeCountryUrl(country),
    geometry: globeCountryOutlineUrl(country),
    children: taxonomy.browseLayers.map((layer) => ({
      id: layer.id,
      label: layer.label,
      url: globeNationLayerIndexUrl(country),
      index: globeNationLayerIndexUrl(country),
      description: layer.description,
    })),
  };
  writeJson(path.join(destRoot, globeCountryRelPath(country, 'index.json')), countryIndex);

  writeJson(path.join(destRoot, globeCountryRelPath(country, 'nation', 'index.json')), {
    version: 1,
    country,
    count: nationsIndex.count,
    states: nationsIndex.states,
  });

  for (const detail of nationDetails) {
    writeJson(
      path.join(destRoot, globeCountryRelPath(country, 'nation', detail.state, 'index.json')),
      {
        version: 1,
        country,
        state: detail.state,
        label: detail.name,
        fips: detail.fips,
        geometry: globeNationShapeUrl(detail.state, country),
        index: globeNationLayerIndexUrl(country),
        entries: [],
      }
    );
  }
}

export function writeJapanNamespaceIndexes(options: {
  destRoot: string;
  prefectureFeatures: Feature<Polygon | MultiPolygon>[];
}): void {
  const { destRoot, prefectureFeatures } = options;
  const country = 'jp' as const;
  const { prefecturesIndex, prefectureDetails } = buildJapanPrefectureIndexes(
    prefectureFeatures,
    country
  );
  const taxonomy = countryTaxonomy(country);

  const countryIndex: GlobeIndex = {
    version: 1,
    title: taxonomy.label,
    url: globeCountryUrl(country),
    geometry: globeCountryOutlineUrl(country),
    children: taxonomy.browseLayers.map((layer) => ({
      id: layer.id,
      label: layer.label,
      url: globeJapanPrefectureLayerIndexUrl(country),
      index: globeJapanPrefectureLayerIndexUrl(country),
      description: layer.description,
    })),
  };
  writeJson(path.join(destRoot, globeCountryRelPath(country, 'index.json')), countryIndex);

  writeJson(path.join(destRoot, globeCountryRelPath(country, 'prefecture', 'index.json')), {
    version: 1,
    country,
    count: prefecturesIndex.count,
    states: prefecturesIndex.states,
  });

  for (const detail of prefectureDetails) {
    writeJson(
      path.join(destRoot, globeCountryRelPath(country, 'prefecture', detail.state, 'index.json')),
      {
        version: 1,
        country,
        state: detail.state,
        label: detail.name,
        fips: detail.fips,
        geometry: globeJapanPrefectureShapeUrl(detail.state, country),
        index: globeJapanPrefectureLayerIndexUrl(country),
        entries: [],
      }
    );
  }
}

export function buildGlobeBrowseByCountryCatalog(options: {
  includeUs?: boolean;
  includeCanada?: boolean;
  includeUk?: boolean;
  includeJapan?: boolean;
}): { version: 1; label: string; children: GlobeNavNode[] } {
  const children: GlobeNavNode[] = [];
  const includeUs = options.includeUs ?? true;
  const includeCanada = options.includeCanada ?? false;
  const includeUk = options.includeUk ?? false;
  const includeJapan = options.includeJapan ?? false;

  if (includeUs) {
    children.push({
      id: 'us',
      label: 'United States',
      url: globeCountryUrl('us'),
      index: globeCountryUrl('us'),
      description: 'County, state, ZIP, cities, and census place shapes',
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


  if (includeUk) {
    children.push({
      id: 'gb',
      label: 'United Kingdom',
      url: globeCountryUrl('gb'),
      index: globeCountryUrl('gb'),
      description: 'Constituent nation boundaries',
    });
  }

  if (includeJapan) {
    children.push({
      id: 'jp',
      label: 'Japan',
      url: globeCountryUrl('jp'),
      index: globeCountryUrl('jp'),
      description: 'Prefecture boundaries',
    });
  }

  return {
    version: 1,
    label: 'By Country',
    children,
  };
}

function formatCrosswalkTierDescription(
  subject: string,
  tiers: readonly number[],
  tierKind: 'resolution' | 'precision'
): string {
  const first = tiers[0];
  const last = tiers[tiers.length - 1];
  if (first === undefined || last === undefined) {
    return `${subject} to ZIP code crosswalk.`;
  }
  const tierLabel = first === last ? tierKind : `${tierKind}s`;
  const range = first === last ? String(first) : `${first} through ${last}`;
  return `${subject} to ZIP code crosswalk at ${tierLabel} ${range}.`;
}

export function buildGlobeRootManifest(
  assets: GlobeAssetEntry[],
  builtAt: string,
  providers: GlobeManifestV2['providers'] = [],
  options: {
    includeMarkets?: boolean;
    includeUs?: boolean;
    includeCanada?: boolean;
    includeUk?: boolean;
    includeJapan?: boolean;
    includeH3?: boolean;
  includeGeohash?: boolean;
  } = {}
): GlobeManifestV2 {
  const includeUs = options.includeUs ?? true;
  const includeCanada = options.includeCanada ?? false;
  const includeUk = options.includeUk ?? false;
  const includeJapan = options.includeJapan ?? false;
  const includeH3 = (options.includeH3 ?? false) && includeUs;
  const includeGeohash = (options.includeGeohash ?? false) && includeUs;
  const manifestProviders = providers;
  const children: GlobeNavNode[] = [];

  if (includeUs || includeCanada || includeUk || includeJapan) {
    children.push({
      id: 'country',
      label: 'By Country',
      url: '/country',
      index: '/country',
      description: 'United States, Canada, United Kingdom, and Japan administrative shapes',
    });
  }

  if (includeH3) {
    children.push({
      id: 'h3',
      label: 'By H3',
      url: globeH3IndexUrl(),
      index: globeH3IndexUrl(),
      description: formatCrosswalkTierDescription(
        'H3 cell',
        PLATFORM_H3_CROSSWALK_EXPORT_TIERS,
        'resolution'
      ),
    });
  }

  if (includeGeohash) {
    children.push({
      id: 'geohash',
      label: 'By Geohash',
      url: globeGeohashIndexUrl(),
      index: globeGeohashIndexUrl(),
      description: formatCrosswalkTierDescription(
        'Geohash',
        PLATFORM_GEOHASH_CROSSWALK_EXPORT_TIERS,
        'precision'
      ),
    });
  }


  const defaultCountry = !includeUs && includeCanada
    ? 'ca'
    : !includeUs && !includeCanada && includeUk
      ? 'gb'
      : !includeUs && !includeCanada && !includeUk && includeJapan
        ? 'jp'
        : GLOBE_DEFAULT_COUNTRY;

  return {
    version: 2,
    packageId: SHAPES_CDN_PACKAGE_ID,
    builtAt,
    namespace: CDN_NAMESPACE,
    browseIndex: globeCountryUrl(defaultCountry),
    defaultCountry,
    providers: manifestProviders,
    children,
    assetCount: assets.length,
    totalBytes: assets.reduce((sum, a) => sum + a.bytes, 0),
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
