import type { Feature, MultiPolygon, Polygon } from 'geojson';
import type { GlobeCountry, GlobeStateEntry, GlobeStatesIndex } from '../../../app/types/globe.js';
import { nationNameFromCode } from '../../adapters/uk/nations.js';
import { globeNationShapeUrl, globeNationLayerIndexUrl } from '../../../app/paths-node.js';

export function buildUkNationIndexes(
  features: Feature<Polygon | MultiPolygon>[],
  country: GlobeCountry = 'gb'
): { nationsIndex: GlobeStatesIndex; nationDetails: Array<{ state: string; name: string; fips: string }> } {
  const states: GlobeStateEntry[] = [];
  const nationDetails: Array<{ state: string; name: string; fips: string }> = [];

  for (const feature of features) {
    const stateCode = String(feature.properties?.stateCode ?? '').toLowerCase();
    if (!stateCode) continue;
    const fips = String(feature.properties?.ctry23cd ?? feature.properties?.stateFips ?? '').trim();
    const name = String(feature.properties?.name ?? nationNameFromCode(stateCode));

    states.push({
      code: stateCode,
      fips,
      name,
      url: globeNationShapeUrl(stateCode, country),
      index: globeNationLayerIndexUrl(country),
      countyCount: 0,
      geometry: globeNationShapeUrl(stateCode, country),
    });
    nationDetails.push({ state: stateCode, name, fips });
  }

  states.sort((left, right) => left.code.localeCompare(right.code));
  nationDetails.sort((left, right) => left.state.localeCompare(right.state));

  return {
    nationsIndex: {
      version: 1,
      country,
      count: states.length,
      states,
    },
    nationDetails,
  };
}
