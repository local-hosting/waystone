/**
 * Re-export capped `/us/indexes/states.json` + per-state shards without full globe dist run.
 */
import fs from 'fs';
import path from 'path';
import { exportStateBoundaries } from './export-state-boundaries.js';
import { buildCdnStatesCollection } from './state-cdn-feature.js';
import { readStateFeatures, resolveShapesCdnStatesSrc } from './states-source.js';
import { validateShapesCdnStatesDocument } from '../../core/deploy/validate-globe-shapes.js';
import { CDN_BUILD } from '../../src/repo-paths.js';

export function exportStatesOnly(options: {
  destRoot: string;
  crosswalkBuild?: string;
}): { bulkBytes: number; featureCount: number } {
  const crosswalkBuild = options.crosswalkBuild ?? path.resolve('build/crosswalk');
  const statesSrc = resolveShapesCdnStatesSrc(crosswalkBuild);
  const collection = buildCdnStatesCollection(readStateFeatures(statesSrc));
  const validationError = validateShapesCdnStatesDocument(collection);
  if (validationError) {
    throw new Error(`states export validation failed: ${validationError}`);
  }
  const result = exportStateBoundaries({ destRoot: options.destRoot, statesCollection: collection });
  return { bulkBytes: result.bulkBytes, featureCount: collection.features.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const destRoot = process.argv[2] ?? CDN_BUILD;
  const crosswalkBuild = process.argv[3];
  const { bulkBytes, featureCount } = exportStatesOnly({ destRoot, crosswalkBuild });
  console.log(
    JSON.stringify({
      destRoot,
      featureCount,
      bulkMB: (bulkBytes / 1_000_000).toFixed(2),
    })
  );
}
