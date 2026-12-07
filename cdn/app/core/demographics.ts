/**
 * Legacy Globe CDN demographics loaders (deprecated).
 * Globe CDN is geo-only for ACS attributes. Crosswalk indexes live under
 * `/us/indexes/` — see `shapes-crosswalk.ts`.
 */

import type { ShapesCdnClient } from '../paths.js';

export type { ShapesCdnClientLog, LoadShapesCrosswalkFromCdnOptions } from './shapes-crosswalk.js';
export {
  loadDmaRegionMapFromCdn,
  loadShapesCrosswalkFromCdn,
  loadShapesCrosswalkStemFromCdn,
} from './shapes-crosswalk.js';

export type LoadMarketDemographicsFromCdnOptions = {
  concurrency?: number;
  log?: import('./shapes-crosswalk.js').ShapesCdnClientLog;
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
