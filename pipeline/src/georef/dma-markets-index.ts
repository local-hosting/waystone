/**
 * DMA browse metadata (Nielsen slug, display name, rank) for CDN / fieldwise-feeds geo-catalog.
 * Ranks change by vintage — publish via fieldwise-feeds, not app bootstrap.
 */

import * as fs from 'fs';
import * as path from 'path';
import { nielsenAdapterPaths } from '../../adapters/nielsen/paths.js';
import { readJson } from '../fs/io.js';
import { canonicalDmaSlug } from './county-dma-index.js';

export type DmaMarketIndexEntry = {
  slug: string;
  name: string;
  rank: number;
};

export type GeorefDmaMarketsIndex = {
  version: 1;
  count: number;
  items: DmaMarketIndexEntry[];
};

type NielsenIndexFile = {
  items?: Array<{ slug?: string; name?: string; rank?: number }>;
};

export function buildDmaMarketsIndex(): GeorefDmaMarketsIndex {
  const indexPath = path.join(nielsenAdapterPaths.data, 'index.json');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`missing Nielsen DMA index at ${indexPath}`);
  }
  const raw = readJson<NielsenIndexFile>(indexPath);
  const items: DmaMarketIndexEntry[] = [];
  for (const entry of raw.items ?? []) {
    const slug = canonicalDmaSlug(String(entry.slug ?? '').trim());
    const name = String(entry.name ?? '').trim();
    const rank = Number(entry.rank);
    if (!slug || !name || !Number.isFinite(rank)) continue;
    items.push({ slug, name, rank });
  }
  items.sort((a, b) => a.rank - b.rank || a.slug.localeCompare(b.slug));
  return { version: 1, count: items.length, items };
}
