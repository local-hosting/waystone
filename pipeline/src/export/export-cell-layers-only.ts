/**
 * Re-export unified cell layer bundles without full globe dist run.
 */
import fs from 'fs';
import path from 'path';
import { exportCellLayerBundles } from './export-cell-layers.js';
import { resolveShapesCdnCountiesSrc } from './counties-source.js';
import type { CountyFeature } from '../types/county-feature.js';
import { CDN_BUILD } from '../repo-paths.js';
import { writeLegacyCompatDistAssets } from './write-legacy-compat-assets.js';

export function exportCellLayerBundlesOnly(options: {
  destRoot: string;
  georefBuild?: string;
  countiesSrc?: string;
}): { bundleCount: number; totalBytes: number } {
  const georefBuild = options.georefBuild ?? path.resolve('build/georef');
  const countiesSrc = options.countiesSrc ?? resolveShapesCdnCountiesSrc(georefBuild);
  const raw = JSON.parse(fs.readFileSync(countiesSrc, 'utf8')) as { features?: CountyFeature[] };
  const features = raw.features ?? [];
  if (!features.length) {
    throw new Error(`cell layers export: no features in ${countiesSrc}`);
  }
  const result = exportCellLayerBundles({ destRoot: options.destRoot, countyFeatures: features });
  writeLegacyCompatDistAssets(options.destRoot);
  return { bundleCount: result.bundleCount, totalBytes: result.totalBytes };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const destRoot = process.argv[2] ?? CDN_BUILD;
  const { bundleCount, totalBytes } = exportCellLayerBundlesOnly({ destRoot });
  console.log(JSON.stringify({ destRoot, bundleCount, totalMB: (totalBytes / 1_000_000).toFixed(2) }));
}
