/**
 * US geo index crosswalk loaders — fieldwise-shapes CDN only (not lockers).
 */

import type { GlobeCdnClient } from '../paths.js';
import {
  globeGeorefCrosswalkUrl,
  globeZipH3IndexUrl,
  resolveGlobeCdnUrl,
} from '../paths.js';
import { fetchGlobeCdnJson } from './fetch.js';

export type GlobeCdnClientLog = (
  message: string,
  meta?: Record<string, unknown>
) => void;

export type LoadGeorefCrosswalkFromCdnOptions = {
  log?: GlobeCdnClientLog;
};

/** H3 cell id → ZIP codes from `/us/indexes/zip-h3-index.json`. */
export async function loadGeorefCrosswalkFromCdn(
  client: GlobeCdnClient,
  options: LoadGeorefCrosswalkFromCdnOptions = {}
): Promise<Record<string, string[]> | null> {
  const url = resolveGlobeCdnUrl(client.baseUrl, globeZipH3IndexUrl());
  try {
    const data = await fetchGlobeCdnJson<Record<string, string[]>>(url);
    if (!data || typeof data !== 'object') return null;
    options.log?.('georef crosswalk loaded from cdn', {
      cells: Object.keys(data).length,
    });
    return data;
  } catch (err) {
    options.log?.('georef crosswalk cdn load failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

/** DMA slug → macro-region id from `/us/indexes/crosswalks/dma-region.json`. */
export async function loadDmaRegionMapFromCdn(
  client: GlobeCdnClient,
  options: LoadGeorefCrosswalkFromCdnOptions = {}
): Promise<Record<string, string> | null> {
  const url = resolveGlobeCdnUrl(client.baseUrl, globeGeorefCrosswalkUrl('dma-region'));
  try {
    const data = await fetchGlobeCdnJson<Record<string, string>>(url);
    if (!data || typeof data !== 'object') return null;
    options.log?.('dma-region crosswalk loaded from cdn', {
      markets: Object.keys(data).length,
    });
    return data;
  } catch (err) {
    options.log?.('dma-region crosswalk cdn load failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

export async function loadGeorefCrosswalkStemFromCdn<T>(
  client: GlobeCdnClient,
  stem: string
): Promise<T | null> {
  const url = resolveGlobeCdnUrl(client.baseUrl, globeGeorefCrosswalkUrl(stem));
  try {
    return await fetchGlobeCdnJson<T>(url);
  } catch {
    return null;
  }
}
