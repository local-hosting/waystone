/**
 * Fetch Globe CDN demographics artifacts and wire @corio-platforms/geokit loaders.
 * Pass a GlobeCdnClient from @corio-platforms/cdn/paths (origin from app env).
 */

import {
  loadDemographicsData,
  loadH3ZipIndex,
} from '@corio-platforms/geokit/demographics';
import { expandH3CellId } from '../h3-cell-id.js';
import type { GlobeCdnClient } from '../paths.js';

export type GlobeCdnClientLog = (
  message: string,
  meta?: Record<string, unknown>
) => void;

export type LoadMarketDemographicsFromCdnOptions = {
  concurrency?: number;
  log?: GlobeCdnClientLog;
};

const zipH3IndexByBase = new Map<
  string,
  Promise<Record<string, string[]> | null>
>();
const marketCellsByBase = new Map<
  string,
  Promise<Record<string, string[]> | null>
>();

function toMarketSlug(market: string): string {
  return String(market)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

/** H3 r5 → ZIP crosswalk from Globe CDN. Cached per client base URL. */
export async function loadGeorefCrosswalkFromCdn(
  client: GlobeCdnClient
): Promise<Record<string, string[]> | null> {
  let pending = zipH3IndexByBase.get(client.baseUrl);
  if (!pending) {
    pending = fetchJson<Record<string, string[]>>(client.zipH3IndexUrl());
    zipH3IndexByBase.set(client.baseUrl, pending);
  }
  return pending;
}

async function loadMarketCellsCatalog(
  client: GlobeCdnClient
): Promise<Record<string, string[]> | null> {
  let pending = marketCellsByBase.get(client.baseUrl);
  if (!pending) {
    pending = fetchJson<Record<string, string[]>>(client.marketCellsIndexUrl());
    marketCellsByBase.set(client.baseUrl, pending);
  }
  return pending;
}

function resolveDmaZipCodes(
  cells: string[],
  h3Index: Record<string, string[]>
): string[] {
  const zipSet = new Set<string>();
  for (const compactCell of cells) {
    const zips = h3Index[expandH3CellId(compactCell)];
    if (!zips) continue;
    for (const zip of zips) zipSet.add(zip);
  }
  return [...zipSet].sort();
}

function parseZipDemographicsFeature(
  raw: unknown
): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;
  const props = (raw as { properties?: Record<string, unknown> }).properties;
  if (!props) return null;
  const zip = props.zip;
  if (typeof zip !== 'string' || !zip) return null;
  return props;
}

async function fetchZipDemographicsBatch(
  client: GlobeCdnClient,
  zips: string[],
  concurrency: number
): Promise<Record<string, Record<string, unknown>>> {
  const out: Record<string, Record<string, unknown>> = {};
  let cursor = 0;

  async function worker(): Promise<void> {
    while (cursor < zips.length) {
      const index = cursor++;
      const zip = zips[index];
      const raw = await fetchJson<unknown>(client.zipDemographicsUrl(zip));
      const props = parseZipDemographicsFeature(raw);
      if (props) out[zip] = props;
    }
  }

  const workers = Math.min(concurrency, zips.length);
  if (workers > 0) {
    await Promise.all(Array.from({ length: workers }, () => worker()));
  }
  return out;
}

/**
 * Load all ZIP demographics for a DMA from Globe CDN zip atoms + market-cells index.
 */
export async function loadMarketDemographicsFromCdn(
  client: GlobeCdnClient,
  marketSlug: string,
  options: LoadMarketDemographicsFromCdnOptions = {}
): Promise<boolean> {
  const slug = toMarketSlug(marketSlug);
  if (!slug) return false;

  const log = options.log;
  const t0 = performance.now();
  const [h3Index, marketCells] = await Promise.all([
    loadGeorefCrosswalkFromCdn(client),
    loadMarketCellsCatalog(client),
  ]);

  if (!h3Index) {
    log?.('globe cdn zip-h3 index missing');
    return false;
  }
  if (!marketCells) {
    log?.('globe cdn market-cells index missing');
    return false;
  }

  const cells = marketCells[slug];
  if (!cells?.length) {
    log?.('globe cdn market has no cells', { slug });
    return false;
  }

  const zipCodes = resolveDmaZipCodes(cells, h3Index);
  if (zipCodes.length === 0) {
    log?.('globe cdn market resolved no zips', { slug, cells: cells.length });
    return false;
  }

  loadH3ZipIndex(h3Index);

  const concurrency = options.concurrency ?? 24;
  const zips = await fetchZipDemographicsBatch(client, zipCodes, concurrency);
  if (Object.keys(zips).length === 0) {
    log?.('globe cdn dma zip fetch returned empty', { slug });
    return false;
  }

  loadDemographicsData(zips);

  log?.('globe cdn market demographics loaded', {
    slug,
    cells: cells.length,
    zipsRequested: zipCodes.length,
    zipsLoaded: Object.keys(zips).length,
    ms: Math.round(performance.now() - t0),
  });
  return true;
}

/** Prefetch CDN indexes (non-blocking). */
export function prefetchCdnDemographicsIndexes(client: GlobeCdnClient): void {
  void loadGeorefCrosswalkFromCdn(client);
  void loadMarketCellsCatalog(client);
}
