/**
 * @legacy-compat — on-disk assets for live shapes.example URL layout.
 * Gated by `WAYSTONE_SHAPES_LEGACY_COMPAT` (default on). Remove module when flag defaults off.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { CellLayerId } from '../../../app/types/cell-layers.js';
import type {
  LegacyCellLayerCatalogV1,
  LegacyMarketsBrowseIndexV1,
} from '../../../app/types/legacy-compat.js';
import { isShapesCdnLegacyCompatEnabled } from '../../../app/edge/legacy-compat.js';
import { ensureDir, readJson, writeJson } from '../../src/fs/io.js';

export type LegacyCompatDistWriteResult = {
  wroteCellLayersCatalog: boolean;
  wroteMarketsIndex: boolean;
};

function collectLegacyCellLayerIds(
  destRoot: string,
  resolutions: readonly number[]
): string[] {
  const cellIds = new Set<string>();
  const h3Dir = path.join(destRoot, 'h3');

  for (const resolution of resolutions) {
    const tierDir = path.join(h3Dir, `r${resolution}`);
    if (!fs.existsSync(tierDir)) continue;
    for (const entry of fs.readdirSync(tierDir)) {
      if (!entry.endsWith('.json') || entry === 'index.json') continue;
      const shardPath = path.join(tierDir, entry);
      const shard = readJson<{ county?: unknown; dma?: unknown }>(shardPath);
      if (!shard.county && !shard.dma) continue;
      cellIds.add(entry.replace(/\.json$/, ''));
    }
  }

  return [...cellIds].sort();
}

/** @legacy-compat — `/cell/layers/index.json` in live `CellLayerCatalogV1` shape. */
function writeLegacyCellLayerCatalog(destRoot: string): boolean {
  const h3CatalogPath = path.join(destRoot, 'h3', 'index.json');
  if (!fs.existsSync(h3CatalogPath)) return false;

  const h3Catalog = readJson<{
    geometry?: {
      keys?: CellLayerId[];
      resolutions?: number[];
      countyMinZoom?: number;
      bundleCount?: number;
    };
  }>(h3CatalogPath);
  const geometry = h3Catalog.geometry;
  if (!geometry) return false;

  const resolutions = geometry.resolutions ?? [];
  const cellIds = collectLegacyCellLayerIds(destRoot, resolutions);
  const catalog: LegacyCellLayerCatalogV1 = {
    version: 1,
    urlPattern: '/cell/{cellId}.json',
    queryLayers: ['county', 'dma'],
    layerKeys: geometry.keys ?? ['county', 'dma'],
    resolutions,
    countyMinZoom: geometry.countyMinZoom ?? 7,
    count: cellIds.length,
    cellIds,
  };

  const catalogDir = path.join(destRoot, 'cell', 'layers');
  ensureDir(catalogDir);
  writeJson(path.join(catalogDir, 'index.json'), catalog);
  return true;
}

/** @legacy-compat — `/markets/index.json` browse hub (legacy DMA base path). */
function writeLegacyMarketsBrowseIndex(destRoot: string): boolean {
  const dmaIndexPath = path.join(destRoot, 'country', 'us', 'market', 'dma', 'index.json');
  if (!fs.existsSync(dmaIndexPath)) return false;

  const marketsIndex: LegacyMarketsBrowseIndexV1 = {
    version: 1,
    browseIndex: '/us',
    providers: [
      {
        id: 'dma',
        label: 'DMA',
        basePath: '/markets/dma',
      },
    ],
  };

  const marketsDir = path.join(destRoot, 'markets');
  ensureDir(marketsDir);
  writeJson(path.join(marketsDir, 'index.json'), marketsIndex);
  return true;
}

/** @legacy-compat */
export function writeLegacyCompatDistAssets(destRoot: string): LegacyCompatDistWriteResult {
  if (!isShapesCdnLegacyCompatEnabled()) {
    return { wroteCellLayersCatalog: false, wroteMarketsIndex: false };
  }

  return {
    wroteCellLayersCatalog: writeLegacyCellLayerCatalog(destRoot),
    wroteMarketsIndex: writeLegacyMarketsBrowseIndex(destRoot),
  };
}
