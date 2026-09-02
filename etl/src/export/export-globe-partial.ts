/**
 * Re-export one CDN layer group into an existing build (no destRoot wipe).
 */

import * as fs from 'fs';
import * as path from 'path';
import { printSuccess } from '../pipeline/log.js';
import { printSectionBox } from '../pipeline/section-box.js';
import { CDN_BUILD, CROSSWALK_BUILD } from '../repo-paths.js';
import { exportStateBoundaries } from './export-state-boundaries.js';
import { exportCellLayerBundles } from './export-cell-layers.js';
import { writeLegacyCompatDistAssets } from './write-legacy-compat-assets.js';
import { buildCdnStatesCollection } from './state-cdn-feature.js';
import { readStateFeatures, resolveShapesCdnStatesSrc } from './states-source.js';
import { resolveShapesCdnCountiesSrc } from './counties-source.js';
import { toCdnCountyCollection } from './county-cdn-feature.js';
import type { CountyFeature } from '../types/county-feature.js';
import { validateShapesCdnStatesDocument } from './validate-globe-shapes.js';
import {
  logCellLayerExport,
  logStatesExport,
} from './export-globe-log.js';
import {
  buildGlobeBuildPlan,
  parseGlobePartialStep,
  printGlobeBuildPlan,
  type GlobeBuildStepId,
} from './globe-build-plan.js';
import { printGlobeAssetSummary } from './globe-asset-summary.js';

export { parseGlobePartialStep };

function readCountyFeaturesForExport(crosswalkBuild: string, countiesSrc?: string): CountyFeature[] {
  const src = countiesSrc ?? resolveShapesCdnCountiesSrc(crosswalkBuild);
  const raw = JSON.parse(fs.readFileSync(src, 'utf8')) as { features?: CountyFeature[] };
  const features = raw.features ?? [];
  if (!features.length) {
    throw new Error(`cdn partial export: no county features in ${src}`);
  }
  return features;
}

export async function runShapesCdnPartial(options: {
  step: GlobeBuildStepId;
  destRoot?: string;
  crosswalkBuild?: string;
  countiesSrc?: string;
}): Promise<void> {
  const step = options.step;
  const destRoot = options.destRoot ?? CDN_BUILD;
  const crosswalkBuild = options.crosswalkBuild ?? CROSSWALK_BUILD;

  const plan = buildGlobeBuildPlan({ partialStep: step, includeMarkets: true });
  printSectionBox('Globe CDN', `partial · ${step}`);
  printGlobeBuildPlan(plan);

  fs.mkdirSync(destRoot, { recursive: true });

  switch (step) {
    case 'states': {
      const statesSrc = resolveShapesCdnStatesSrc(crosswalkBuild);
      const collection = buildCdnStatesCollection(readStateFeatures(statesSrc));
      const validationError = validateShapesCdnStatesDocument(collection);
      if (validationError) {
        throw new Error(`states export validation failed: ${validationError}`);
      }
      const result = exportStateBoundaries({ destRoot, statesCollection: collection });
      logStatesExport(collection.features.length, result);
      break;
    }
    case 'cell-layers': {
      const features = readCountyFeaturesForExport(crosswalkBuild, options.countiesSrc);
      const result = exportCellLayerBundles({ destRoot, countyFeatures: features });
      logCellLayerExport(result.bundleCount, result.totalBytes, result.catalogUrl);
      const legacyCompat = writeLegacyCompatDistAssets(destRoot);
      if (legacyCompat.wroteCellLayersCatalog || legacyCompat.wroteMarketsIndex) {
        console.log(
          `  legacy compat: cell/layers=${legacyCompat.wroteCellLayersCatalog}, markets=${legacyCompat.wroteMarketsIndex}`
        );
      }
      break;
    }
    default:
      throw new Error(`cdn partial export: step "${step}" is not available for --only`);
  }

  printGlobeAssetSummary(destRoot);

  printSuccess(`globe dist partial export done (${step}) → ${path.relative(process.cwd(), destRoot)}`);
}
