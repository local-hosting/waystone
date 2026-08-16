import {
  dmaCatalogEntriesFromRegionIndex,
  dmaRegionIndexUrl,
  fetchDmaMarketCatalog,
  fetchGlobeCdnJson,
} from '../client/index.js';
import type { DmaRegionClusterIndex } from '../types/dma.js';
import type { DmaColorCatalogRequest } from '@doppler-group/geokit/geojson-loader';
import type { DmaMarketColorInput } from '../utils/dma-colors.js';

export async function fetchGlobeCdnDmaColorCatalog(
  options: DmaColorCatalogRequest
): Promise<DmaMarketColorInput[]> {
  const url = dmaRegionIndexUrl(options.cdnBase ?? '');
  try {
    const index = await fetchGlobeCdnJson<DmaRegionClusterIndex>(url, options);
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
