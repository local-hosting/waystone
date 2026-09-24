import type { Feature, MultiPolygon, Polygon } from 'geojson';
import type { GlobeCountry, GlobeStateEntry, GlobeStatesIndex } from '../../../app/types/globe.js';
import { prefectureNameFromCode } from '../../adapters/japan/prefectures.js';
import {
  globeJapanPrefectureLayerIndexUrl,
  globeJapanPrefectureShapeUrl,
} from '../../../app/paths-node.js';

export function buildJapanPrefectureIndexes(
  features: Feature<Polygon | MultiPolygon>[],
  country: GlobeCountry = 'jp'
): {
  prefecturesIndex: GlobeStatesIndex;
  prefectureDetails: Array<{ state: string; name: string; fips: string }>;
} {
  const states: GlobeStateEntry[] = [];
  const prefectureDetails: Array<{ state: string; name: string; fips: string }> = [];

  for (const feature of features) {
    const stateCode = String(feature.properties?.stateCode ?? '').trim();
    if (!stateCode) continue;
    const fips = String(feature.properties?.ken ?? feature.properties?.stateFips ?? stateCode).trim();
    const name = String(feature.properties?.name ?? prefectureNameFromCode(stateCode));

    states.push({
      code: stateCode,
      fips,
      name,
      url: globeJapanPrefectureShapeUrl(stateCode, country),
      index: globeJapanPrefectureLayerIndexUrl(country),
      countyCount: 0,
      geometry: globeJapanPrefectureShapeUrl(stateCode, country),
    });
    prefectureDetails.push({ state: stateCode, name, fips });
  }

  states.sort((left, right) => left.code.localeCompare(right.code));
  prefectureDetails.sort((left, right) => left.state.localeCompare(right.state));

  return {
    prefecturesIndex: {
      version: 1,
      country,
      count: states.length,
      states,
    },
    prefectureDetails,
  };
}
