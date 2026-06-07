/**
 * Legacy Globe CDN demographics loaders (deprecated).
 * Globe CDN is geo-only (county/state/zip/venue shapes). ACS attributes,
 * H3↔ZIP crosswalks, and market cell catalogs are platform-locker only.
 */

import type { GlobeCdnClient } from '../paths.js';

export type GlobeCdnClientLog = (
  message: string,
  meta?: Record<string, unknown>
) => void;

export type LoadMarketDemographicsFromCdnOptions = {
  concurrency?: number;
  log?: GlobeCdnClientLog;
};

/** @deprecated Globe CDN is geo-only — H3↔ZIP crosswalk lives on platform lockers. */
export async function loadGeorefCrosswalkFromCdn(
  _client: GlobeCdnClient
): Promise<Record<string, string[]> | null> {
  return null;
}

/**
 * @deprecated ACS attributes are platform-locker only; Globe CDN ZIP shards are geo-only.
 */
export async function loadMarketDemographicsFromCdn(
  _client: GlobeCdnClient,
  _marketSlug: string,
  options: LoadMarketDemographicsFromCdnOptions = {}
): Promise<boolean> {
  options.log?.('globe cdn demographics deprecated — use platform lockers');
  return false;
}

/** @deprecated Globe CDN no longer ships attribute indexes — no-op. */
export function prefetchCdnDemographicsIndexes(_client: GlobeCdnClient): void {
  /* geo-only CDN; crosswalk + market-cells are platform lockers */
}
