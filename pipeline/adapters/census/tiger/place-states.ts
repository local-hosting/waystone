/**
 * US state FIPS codes for per-state TIGER Place shapefile downloads.
 */

import { FIPS_TO_STATE } from '../../../host/stacks/platform-geo/platform-geo-shard.js';

export { FIPS_TO_STATE };

export const US_STATE_FIPS = Object.keys(FIPS_TO_STATE).sort();

export function stateCodeFromFips(fips: string): string | undefined {
  return FIPS_TO_STATE[fips.trim().padStart(2, '0')];
}

export function parsePlaceZipStateFips(filename: string): string | undefined {
  const match = filename.match(/tl_\d{4}_(\d{2})_place\.zip$/i);
  return match?.[1];
}
