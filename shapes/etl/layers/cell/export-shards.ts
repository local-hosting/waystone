/**
 * Write per-feature GeoJSON shards for Globe CDN (counties, ZIPs, markets).
 */

import * as path from 'path';
import { ensureDir, isDestOlderThan, writeJson } from '../../src/fs/io.js';
import { createProgressBar, progressEnabled } from '../../src/cli/progress.js';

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
  options?: { sourceMtimeMs?: number; progressLabel?: string }
): WriteGeoJsonFeatureShardsResult {
  ensureDir(destDir);
  let written = 0;
  let skipped = 0;
  const sourceMtimeMs = options?.sourceMtimeMs;
  const progressLabel = options?.progressLabel ?? path.basename(destDir);
  const bar =
    features.length > 0 && progressEnabled()
      ? createProgressBar({
          label: progressLabel,
          total: features.length,
          mode: 'count',
        })
      : null;

  for (let index = 0; index < features.length; index++) {
    const feature = features[index]!;
    const key = shardKey(feature.properties);
    if (!key) continue;
    const destPath = path.join(destDir, key);
    if (sourceMtimeMs != null && !isDestOlderThan(destPath, sourceMtimeMs)) {
      skipped += 1;
    } else {
      writeJson(destPath, feature);
      written += 1;
    }
    if (bar) bar.set(index + 1);
  }

  if (bar) {
    const preserved = skipped > 0 ? `, ${skipped.toLocaleString()} preserved` : '';
    bar.done(`${written.toLocaleString()} written${preserved}`);
  }

  return { written, skipped };
}
