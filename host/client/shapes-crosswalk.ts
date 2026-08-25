/**
 * US geo index crosswalk loaders — fieldwise-shapes CDN only (not lockers).
 */

import type { ShapesCdnClient } from '../paths.js';
import {
  globeShapesCrosswalkUrl,
  globeZipH3IndexUrl,
  resolveShapesCdnUrl,
} from '../paths.js';
import { fetchShapesCdnJson } from './fetch.js';

export type ShapesCdnClientLog = (
  message: string,
  meta?: Record<string, unknown>
) => void;

export type LoadShapesCrosswalkFromCdnOptions = {
  log?: ShapesCdnClientLog;
};

/** H3 cell id → ZIP codes from `/us/indexes/zip-h3-index.json`. */
export async function loadShapesCrosswalkFromCdn(
  client: ShapesCdnClient,
  options: LoadShapesCrosswalkFromCdnOptions = {}
): Promise<Record<string, string[]> | null> {
  const url = resolveShapesCdnUrl(client.baseUrl, globeZipH3IndexUrl());
  try {
    const data = await fetchShapesCdnJson<Record<string, string[]>>(url);
    if (!data || typeof data !== 'object') return null;
    options.log?.('shapes crosswalk loaded from cdn', {
      cells: Object.keys(data).length,
    });
    return data;
  } catch (err) {
    options.log?.('shapes crosswalk cdn load failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

/** DMA slug → macro-region id from `/us/indexes/crosswalks/dma-region.json`. */
export async function loadDmaRegionMapFromCdn(
  client: ShapesCdnClient,
  options: LoadShapesCrosswalkFromCdnOptions = {}
): Promise<Record<string, string> | null> {
  const url = resolveShapesCdnUrl(client.baseUrl, globeShapesCrosswalkUrl('dma-region'));
  try {
    const data = await fetchShapesCdnJson<Record<string, string>>(url);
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

export async function loadShapesCrosswalkStemFromCdn<T>(
  client: ShapesCdnClient,
  stem: string
): Promise<T | null> {
  const url = resolveShapesCdnUrl(client.baseUrl, globeShapesCrosswalkUrl(stem));
  try {
    return await fetchShapesCdnJson<T>(url);
  } catch {
    return null;
  }
}
