/** Minimal CDN URL builders for the static viewer (no src/paths.ts barrel). */

import type { ShapesCdnCountry as GlobeCountry } from '../../../../src/types/globe-cdn.js';

const GLOBE_DEFAULT_COUNTRY: GlobeCountry = 'us';

function cdnUrl(country: GlobeCountry, ...segments: string[]): string {
  return `/country/${country}/${segments.filter(Boolean).join('/')}`;
}

export function globeStatesBulkUrl(country: GlobeCountry = GLOBE_DEFAULT_COUNTRY): string {
  return cdnUrl(country, 'indexes', 'states.json');
}

export function globeCountryOutlineUrl(country: GlobeCountry = GLOBE_DEFAULT_COUNTRY): string {
  return cdnUrl(country, 'indexes', 'country.json');
}
