/**
 * Re-export capped `/us/indexes/states.json` + per-state shards without full globe dist run.
 */
import fs from 'fs';
import path from 'path';
import { exportStateBoundaries } from './export-state-boundaries.js';
import { buildCdnStatesCollection } from './state-cdn-feature.js';
import { readStateFeatures, resolveShapesCdnStatesSrc } from './states-source.js';
import { validateShapesCdnStatesDocument } from '../../core/deploy/validate-globe-shapes.js';
import { CDN_BUILD, US_CROSSWALK_BUILD } from '../../src/repo-paths.js';

export function exportStatesOnly(options: {
  destRoot: string;
  usCrosswalkBuild?: string;
}): { bulkBytes: number; featureCount: number } {
  const usCrosswalkBuild = options.usCrosswalkBuild ?? US_CROSSWALK_BUILD;
  const statesSrc = resolveShapesCdnStatesSrc(usCrosswalkBuild);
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
  const usCrosswalkBuild = process.argv[3];
  const { bulkBytes, featureCount } = exportStatesOnly({ destRoot, usCrosswalkBuild });
  console.log(
    JSON.stringify({
      destRoot,
      featureCount,
      bulkMB: (bulkBytes / 1_000_000).toFixed(2),
    })
  );
}
