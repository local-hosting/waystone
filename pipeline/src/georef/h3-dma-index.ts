/**
 * H3 r5 compact cell → Nielsen DMA slug (attribute layer shard key).
 */

import { compactH3CellId } from '@doppler-group/geokit/h3';
import { normalizeDmaSlug } from '../lockers/constants.js';

export function buildH3ToDmaMap(
  marketCells: Record<string, string[]>
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const [dmaSlug, cells] of Object.entries(marketCells)) {
    const slug = normalizeDmaSlug(dmaSlug);
    if (!slug) continue;
    for (const cell of cells) {
      const compact = compactH3CellId(cell);
      if (compact) map[compact] = slug;
    }
  }
  return map;
}

export function resolveDmaSlugFromH3(
  h3Cell: string,
  h3ToDma?: Record<string, string> | null,
  marketCells?: Record<string, string[]> | null
): string | null {
  const compact = compactH3CellId(h3Cell);
  if (!compact) return null;
  const fromMap = h3ToDma?.[compact];
  if (fromMap) return normalizeDmaSlug(fromMap);
  if (marketCells) {
    for (const [dmaSlug, cells] of Object.entries(marketCells)) {
      if (cells.some(cell => compactH3CellId(cell) === compact)) {
        return normalizeDmaSlug(dmaSlug);
      }
    }
  }
  return null;
}
