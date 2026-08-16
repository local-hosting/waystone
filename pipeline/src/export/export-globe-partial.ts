/**
 * Re-export one CDN layer group into an existing build (no destRoot wipe).
 */

import * as fs from 'fs';
import * as path from 'path';
import { printSuccess } from '../pipeline/log.js';
import { printSectionBox } from '../pipeline/section-box.js';
import { CDN_BUILD, GEOREF_BUILD } from '../repo-paths.js';
import { exportStateBoundaries } from './export-state-boundaries.js';
import { exportCellLayerBundles } from './export-cell-layers.js';
import { buildCdnStatesCollection } from './state-cdn-feature.js';
import { readStateFeatures, resolveGlobeCdnStatesSrc } from './states-source.js';
import { resolveGlobeCdnCountiesSrc } from './counties-source.js';
import { toCdnCountyCollection } from './county-cdn-feature.js';
import type { CountyFeature } from '../types/county-feature.js';
import { validateGlobeCdnStatesDocument } from './validate-globe-shapes.js';
import {
  logCellLayerExport,
  logStatesExport,
} from './export-globe-log.js';
import {
  buildGlobeCdnBuildPlan,
  parseGlobeCdnPartialStep,
  printGlobeCdnBuildPlan,
  type GlobeCdnBuildStepId,
} from './globe-cdn-build-plan.js';
import { printGlobeCdnAssetSummary } from './globe-cdn-asset-summary.js';

export { parseGlobeCdnPartialStep };

function readCountyFeaturesForExport(georefBuild: string, countiesSrc?: string): CountyFeature[] {
  const src = countiesSrc ?? resolveGlobeCdnCountiesSrc(georefBuild);
  const raw = JSON.parse(fs.readFileSync(src, 'utf8')) as { features?: CountyFeature[] };
  const features = raw.features ?? [];
  if (!features.length) {
    throw new Error(`cdn partial export: no county features in ${src}`);
  }
  return features;
}

export async function runGlobeCdnPartial(options: {
  step: GlobeCdnBuildStepId;
  destRoot?: string;
  georefBuild?: string;
  countiesSrc?: string;
}): Promise<void> {
  const step = options.step;
  const destRoot = options.destRoot ?? CDN_BUILD;
  const georefBuild = options.georefBuild ?? GEOREF_BUILD;

  const plan = buildGlobeCdnBuildPlan({ partialStep: step, includeMarkets: true });
  printSectionBox('Globe CDN', `partial · ${step}`);
  printGlobeCdnBuildPlan(plan);

  fs.mkdirSync(destRoot, { recursive: true });

  switch (step) {
    case 'states': {
      const statesSrc = resolveGlobeCdnStatesSrc(georefBuild);
      const collection = buildCdnStatesCollection(readStateFeatures(statesSrc));
      const validationError = validateGlobeCdnStatesDocument(collection);
      if (validationError) {
        throw new Error(`states export validation failed: ${validationError}`);
      }
      const result = exportStateBoundaries({ destRoot, statesCollection: collection });
      logStatesExport(collection.features.length, result);
      break;
    }
    case 'cell-layers': {
      const features = readCountyFeaturesForExport(georefBuild, options.countiesSrc);
      const result = exportCellLayerBundles({ destRoot, countyFeatures: features });
      logCellLayerExport(result.bundleCount, result.totalBytes, result.catalogUrl);
      break;
    }
    default:
      throw new Error(`cdn partial export: step "${step}" is not available for --only`);
  }

  printGlobeCdnAssetSummary(destRoot);

  printSuccess(`globe cdn partial export done (${step}) → ${path.relative(process.cwd(), destRoot)}`);
}
