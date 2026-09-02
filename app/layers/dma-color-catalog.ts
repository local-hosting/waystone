import { dmaRegionIndexUrl } from '../paths.js';
import type { DmaRegionClusterIndex } from '../types/dma.js';
import type { DmaMarketColorInput } from '../map/config.js';
import { fetchDmaMarketCatalog } from './dma-catalog.js';
import { dmaCatalogEntriesFromRegionIndex } from './dma-regions.js';
import { fetchShapesCdnJson } from '../core/fetch.js';
import type { ShapesCdnFetchOptions } from '../core/fetch-options.js';

export type DmaColorCatalogRequest = ShapesCdnFetchOptions & {
  cdnBase?: string;
};

export async function fetchShapesCdnDmaColorCatalog(
  options: DmaColorCatalogRequest
): Promise<DmaMarketColorInput[]> {
  const url = dmaRegionIndexUrl(options.cdnBase ?? '');
  try {
    const index = await fetchShapesCdnJson<DmaRegionClusterIndex>(url, options);
    if (index?.entries?.length) {
      return dmaCatalogEntriesFromRegionIndex(index).map(({ slug, region }) => ({ slug, region }));
    }
  } catch {
    /* fall through to market catalog */
  }

  const market = await fetchDmaMarketCatalog({ baseUrl: options.cdnBase, init: options.init });
  if (!market?.entries?.length) return [];
  return market.entries.map((entry) => ({
    slug: entry.slug.trim().toLowerCase(),
    region: entry.region?.trim().toLowerCase() || 'unknown',
  }));
}
