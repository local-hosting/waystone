/**
 * Write per-feature GeoJSON shards for Globe CDN (counties, ZIPs, markets).
 */

import * as path from 'path';
import { ensureDir, writeJson } from '../fs/io.js';

export type GeoJsonFeatureLike = {
  type: string;
  geometry?: unknown;
  properties?: Record<string, unknown>;
};

export function writeGeoJsonFeatureShards(
  destDir: string,
  features: GeoJsonFeatureLike[],
  shardKey: (properties: Record<string, unknown> | undefined) => string | undefined
): number {
  ensureDir(destDir);
  let written = 0;
  for (const feature of features) {
    const key = shardKey(feature.properties);
    if (!key) continue;
    writeJson(path.join(destDir, key), feature);
    written++;
  }
  return written;
}
