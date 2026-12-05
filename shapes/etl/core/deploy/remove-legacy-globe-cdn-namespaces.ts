/**
 * Remove legacy CDN namespace trees superseded by `/gh/`, `/h3/`, and US DMA under `/country/us/dma/`.
 */

import * as fs from 'fs';
import * as path from 'path';

const LEGACY_NAMESPACE_DIRS = ['geohash', 'cell', 'markets'] as const;

export function removeLegacyGlobeCdnNamespaces(destRoot: string): void {
  const rmOpts = { recursive: true, force: true } as const;
  for (const name of LEGACY_NAMESPACE_DIRS) {
    const dir = path.join(destRoot, name);
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, rmOpts);
    }
  }
  const legacyDmaMarketDir = path.join(destRoot, 'country/us/market');
  if (fs.existsSync(legacyDmaMarketDir)) {
    fs.rmSync(legacyDmaMarketDir, rmOpts);
  }
}
