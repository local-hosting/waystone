/**
 * Build state indexes from county GeoJSON.
 */

import { countyDisplayName } from './county-cdn-feature.js';
import type { CountyFeature } from '../types/county-feature.js';
import type {
  GlobeCdnCountry,
  GlobeCdnStateDetailIndex,
  GlobeCdnStateEntry,
  GlobeCdnStatesIndex,
} from '@corio-platforms/globe-static/types';
import { FIPS_TO_STATE } from '../stacks/platform-geo/platform-geo-shard.js';
import {
  globeAdminStateIndexUrl,
  globeCountryUrl,
  globeCountyShapeUrl,
  globeStateShapeUrl,
  GLOBE_DEFAULT_COUNTRY,
} from '@corio-platforms/globe-static/paths/node';

const STATE_NAMES: Record<string, string> = {
  al: 'Alabama',
  ak: 'Alaska',
  az: 'Arizona',
  ar: 'Arkansas',
  ca: 'California',
  co: 'Colorado',
  ct: 'Connecticut',
  de: 'Delaware',
  dc: 'District of Columbia',
  fl: 'Florida',
  ga: 'Georgia',
  hi: 'Hawaii',
  id: 'Idaho',
  il: 'Illinois',
  in: 'Indiana',
  ia: 'Iowa',
  ks: 'Kansas',
  ky: 'Kentucky',
  la: 'Louisiana',
  me: 'Maine',
  md: 'Maryland',
  ma: 'Massachusetts',
  mi: 'Michigan',
  mn: 'Minnesota',
  ms: 'Mississippi',
  mo: 'Missouri',
  mt: 'Montana',
  ne: 'Nebraska',
  nv: 'Nevada',
  nh: 'New Hampshire',
  nj: 'New Jersey',
  nm: 'New Mexico',
  ny: 'New York',
  nc: 'North Carolina',
  nd: 'North Dakota',
  oh: 'Ohio',
  ok: 'Oklahoma',
  or: 'Oregon',
  pa: 'Pennsylvania',
  ri: 'Rhode Island',
  sc: 'South Carolina',
  sd: 'South Dakota',
  tn: 'Tennessee',
  tx: 'Texas',
  ut: 'Utah',
  vt: 'Vermont',
  va: 'Virginia',
  wa: 'Washington',
  wv: 'West Virginia',
  wi: 'Wisconsin',
  wy: 'Wyoming',
  pr: 'Puerto Rico',
};

type StateBucket = {
  code: string;
  fips: string;
  counties: GlobeCdnStateDetailIndex['counties'];
};

export function buildStateIndexesFromCounties(
  features: CountyFeature[],
  country: GlobeCdnCountry = GLOBE_DEFAULT_COUNTRY
): { statesIndex: GlobeCdnStatesIndex; stateDetails: GlobeCdnStateDetailIndex[] } {
  const buckets = new Map<string, StateBucket>();

  for (const feat of features) {
    const fips = feat.properties?.fips;
    if (!fips) continue;
    const stateFips = fips.slice(0, 2).padStart(2, '0');
    const code = FIPS_TO_STATE[stateFips];
    if (!code) continue;

    let bucket = buckets.get(code);
    if (!bucket) {
      bucket = { code, fips: stateFips, counties: [] };
      buckets.set(code, bucket);
    }

    bucket.counties.push({
      fips,
      name: countyDisplayName(feat.properties, fips),
      url: globeCountyShapeUrl(fips, country),
    });
  }

  const states: GlobeCdnStateEntry[] = [...buckets.values()]
    .map((b) => ({
      code: b.code,
      fips: b.fips,
      name: STATE_NAMES[b.code] ?? b.code.toUpperCase(),
      url: globeCountryUrl(country, 'state', b.code),
      index: globeAdminStateIndexUrl(b.code, country),
      geometry: globeStateShapeUrl(b.code, country),
      countyCount: b.counties.length,
    }))
    .sort((a, b) => a.code.localeCompare(b.code));

  const stateDetails: GlobeCdnStateDetailIndex[] = [...buckets.values()]
    .map((b) => ({
      version: 1 as const,
      country,
      state: b.code,
      fips: b.fips,
      geometry: globeStateShapeUrl(b.code, country),
      counties: b.counties.sort((a, c) => a.fips.localeCompare(c.fips)),
    }))
    .sort((a, b) => a.state.localeCompare(b.state));

  return {
    statesIndex: { version: 1, country, count: states.length, states },
    stateDetails,
  };
}
