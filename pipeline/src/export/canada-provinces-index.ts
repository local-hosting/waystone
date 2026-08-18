/**
 * Build Canada province indexes (mirrors US states-index from counties).
 */

import type { Feature, MultiPolygon, Polygon } from 'geojson';
import type {
  GlobeCountry,
  GlobeStateDetailIndex,
  GlobeStateEntry,
  GlobeStatesIndex,
} from '../../../host/types/globe.js';
import {
  globeStateDivisionIndexUrl,
  globeStateCityCatalogUrl,
  globeStateCitiesBulkUrl,
  globeStateShapeUrl,
} from '../../../host/paths-node.js';
import { provinceNameFromCode } from '../../adapters/canada/provinces.js';
import type { StatePlaceCatalog } from './export-census-places.js';

export function buildCanadaProvinceIndexes(
  provinceFeatures: Feature<Polygon | MultiPolygon>[],
  placeCatalogs: StatePlaceCatalog[],
  country: GlobeCountry = 'ca'
): { provincesIndex: GlobeStatesIndex; provinceDetails: GlobeStateDetailIndex[] } {
  const placeCatalogByCode = new Map(
    placeCatalogs.map((catalog) => [catalog.state.toLowerCase(), catalog])
  );

  const states: GlobeStateEntry[] = provinceFeatures
    .map((feature) => {
      const code = String(feature.properties?.stateCode ?? '').toLowerCase();
      const pruid = String(feature.properties?.pruid ?? feature.properties?.stateFips ?? '').trim();
      if (!code) return null;

      const catalog = placeCatalogByCode.get(code);
      return {
        code,
        fips: pruid || code,
        name: String(feature.properties?.name ?? provinceNameFromCode(code)),
        url: globeStateDivisionIndexUrl(code, country),
        index: globeStateDivisionIndexUrl(code, country),
        geometry: globeStateShapeUrl(code, country),
        countyCount: catalog?.featureCount ?? 0,
      };
    })
    .filter((entry): entry is GlobeStateEntry => entry != null)
    .sort((a, b) => a.code.localeCompare(b.code));

  const provinceDetails: GlobeStateDetailIndex[] = states.map((state) => ({
    version: 1,
    country,
    state: state.code,
    name: state.name,
    fips: state.fips,
    geometry: state.geometry,
    counties: [],
  }));

  return {
    provincesIndex: { version: 1, country, count: states.length, states },
    provinceDetails,
  };
}

export function canadaCityIndexStates(
  provincesIndex: GlobeStatesIndex,
  placeCatalogs: StatePlaceCatalog[],
  country: GlobeCountry = 'ca'
): Array<{
  code: string;
  name: string;
  url: string;
  index: string;
  geometry: string;
  placeCount: number;
}> {
  const placeCatalogByCode = new Map(
    placeCatalogs.map((catalog) => [catalog.state.toLowerCase(), catalog])
  );

  return provincesIndex.states.map((state) => {
    const catalog = placeCatalogByCode.get(state.code);
    return {
      code: state.code,
      name: state.name,
      url: globeStateDivisionIndexUrl(state.code, country),
      index: globeStateCityCatalogUrl(state.code, country),
      geometry: globeStateCitiesBulkUrl(state.code, country),
      placeCount: catalog?.featureCount ?? 0,
    };
  });
}
