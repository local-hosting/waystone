/**
 * Re-export one CDN layer group into an existing build (no destRoot wipe).
 */

import * as fs from 'fs';
import * as path from 'path';
import { printSuccess } from '../../src/pipeline/log.js';
import { printSectionBox } from '../../src/pipeline/section-box.js';
import { CDN_BUILD, US_CROSSWALK_BUILD } from '../../src/repo-paths.js';
import { exportStateBoundaries } from '../../layers/state/export-state-boundaries.js';
import { exportCellLayerBundles } from '../../layers/cell/export-cell-layers.js';
import { writeLegacyCompatDistAssets } from '../deploy/write-legacy-compat-assets.js';
import { buildCdnStatesCollection } from '../../layers/state/state-cdn-feature.js';
import { readStateFeatures, resolveShapesCdnStatesSrc } from '../../layers/state/states-source.js';
import { resolveShapesCdnCountiesSrc } from '../../layers/county/counties-source.js';
import { toCdnCountyCollection } from '../../layers/county/county-cdn-feature.js';
import type { CountyFeature } from '../../src/types/county-feature.js';
import { validateShapesCdnStatesDocument } from '../deploy/validate-globe-shapes.js';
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

function readCountyFeaturesForExport(usCrosswalkBuild: string, countiesSrc?: string): CountyFeature[] {
  const src = countiesSrc ?? resolveShapesCdnCountiesSrc(usCrosswalkBuild);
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
  usCrosswalkBuild?: string;
  countiesSrc?: string;
}): Promise<void> {
  const step = options.step;
  const destRoot = options.destRoot ?? CDN_BUILD;
  const usCrosswalkBuild = options.usCrosswalkBuild ?? US_CROSSWALK_BUILD;

  const plan = buildGlobeBuildPlan({ partialStep: step, includeMarkets: true });
  printSectionBox('Globe CDN', `partial · ${step}`);
  printGlobeBuildPlan(plan);

  fs.mkdirSync(destRoot, { recursive: true });

  switch (step) {
    case 'states': {
      const statesSrc = resolveShapesCdnStatesSrc(usCrosswalkBuild);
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
      const features = readCountyFeaturesForExport(usCrosswalkBuild, options.countiesSrc);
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
