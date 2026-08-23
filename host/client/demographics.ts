/**
 * Legacy Globe CDN demographics loaders (deprecated).
 * Globe CDN is geo-only for ACS attributes. Crosswalk indexes live under
 * `/us/indexes/` — see `georef-crosswalk.ts`.
 */

import type { ShapesCdnClient } from '../paths.js';

export type { ShapesCdnClientLog, LoadGeorefCrosswalkFromCdnOptions } from './georef-crosswalk.js';
export {
  loadDmaRegionMapFromCdn,
  loadGeorefCrosswalkFromCdn,
  loadGeorefCrosswalkStemFromCdn,
} from './georef-crosswalk.js';

export type LoadMarketDemographicsFromCdnOptions = {
  concurrency?: number;
  log?: import('./georef-crosswalk.js').ShapesCdnClientLog;
};

/**
 * @deprecated ACS attributes are platform-locker only; Globe CDN ZIP shards are geo-only.
 */
export async function loadMarketDemographicsFromCdn(
  _client: ShapesCdnClient,
  _marketSlug: string,
  options: LoadMarketDemographicsFromCdnOptions = {}
): Promise<boolean> {
  options.log?.('globe cdn demographics deprecated — use platform lockers');
  return false;
}

/** @deprecated Globe CDN no longer ships attribute indexes — no-op. */
export function prefetchCdnDemographicsIndexes(_client: ShapesCdnClient): void {
  /* geo-only CDN; crosswalk + market-cells are platform lockers */
}
