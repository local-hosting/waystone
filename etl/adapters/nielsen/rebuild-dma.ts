/**
 * Rebuild committed Nielsen DMA polygons from county shapes (TIGER + dma crosswalk).
 * Counties are rounded once; DMA dissolve uses TopoJSON shared arcs so adjacent markets align.
 */

import * as fs from 'fs';
import { buildDmaShapesFromCounties } from '../../src/crosswalk/dma-shapes.js';
import { readJson } from '../../src/fs/io.js';
import { relFromRoot } from '../../src/adapters/root.js';
import { censusAdapterPaths } from '../census/paths.js';
import { nielsenAdapterPaths } from './paths.js';
import type { CountyFeature } from '../../src/types/county-feature.js';

export function rebuildNielsenDmaFromCounties(options: {
  countiesPath?: string;
  destDir?: string;
} = {}): number {
  const countiesPath = options.countiesPath ?? censusAdapterPaths.countiesAll;
  const destDir = options.destDir ?? nielsenAdapterPaths.data;

  if (!fs.existsSync(countiesPath)) {
    throw new Error(
      `nielsen rebuild: missing counties at ${relFromRoot(countiesPath)} — run: yarn shapes sync tiger-county`
    );
  }

  const countyData = readJson<{ features: CountyFeature[] }>(countiesPath);
  if (!countyData.features?.length) {
    throw new Error(`nielsen rebuild: no county features in ${relFromRoot(countiesPath)}`);
  }

  if (fs.existsSync(destDir)) {
    for (const name of fs.readdirSync(destDir)) {
      if (name.endsWith('.json') && name !== 'index.json') {
        fs.rmSync(`${destDir}/${name}`);
      }
    }
  } else {
    fs.mkdirSync(destDir, { recursive: true });
  }

  return buildDmaShapesFromCounties(countyData.features, destDir);
}
