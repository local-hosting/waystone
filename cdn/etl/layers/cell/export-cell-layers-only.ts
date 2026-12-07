/**
 * Re-export unified cell layer bundles without full globe dist run.
 */
import fs from 'fs';
import path from 'path';
import { exportCellLayerBundles } from './export-cell-layers.js';
import { resolveShapesCdnCountiesSrc } from '../county/counties-source.js';
import type { CountyFeature } from '../../src/types/county-feature.js';
import { CDN_BUILD, US_CROSSWALK_BUILD } from '../../src/repo-paths.js';
import { writeLegacyCompatDistAssets } from '../../core/deploy/write-legacy-compat-assets.js';

export function exportCellLayerBundlesOnly(options: {
  destRoot: string;
  usCrosswalkBuild?: string;
  countiesSrc?: string;
}): { bundleCount: number; totalBytes: number } {
  const usCrosswalkBuild = options.usCrosswalkBuild ?? US_CROSSWALK_BUILD;
  const countiesSrc = options.countiesSrc ?? resolveShapesCdnCountiesSrc(usCrosswalkBuild);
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
