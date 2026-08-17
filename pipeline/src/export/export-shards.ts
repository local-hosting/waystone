/**
 * Write per-feature GeoJSON shards for Globe CDN (counties, ZIPs, markets).
 */

import * as path from 'path';
import { ensureDir, isDestOlderThan, writeJson } from '../fs/io.js';

export type GeoJsonFeatureLike = {
  type: string;
  geometry?: unknown;
  properties?: Record<string, unknown>;
};

export type WriteGeoJsonFeatureShardsResult = {
  written: number;
  skipped: number;
};

export function writeGeoJsonFeatureShards(
  destDir: string,
  features: GeoJsonFeatureLike[],
  shardKey: (properties: Record<string, unknown> | undefined) => string | undefined,
  options?: { sourceMtimeMs?: number }
): WriteGeoJsonFeatureShardsResult {
  ensureDir(destDir);
  let written = 0;
  let skipped = 0;
  const sourceMtimeMs = options?.sourceMtimeMs;

  for (const feature of features) {
    const key = shardKey(feature.properties);
    if (!key) continue;
    const destPath = path.join(destDir, key);
    if (sourceMtimeMs != null && !isDestOlderThan(destPath, sourceMtimeMs)) {
      skipped += 1;
      continue;
    }
    writeJson(destPath, feature);
    written += 1;
  }

  return { written, skipped };
}
