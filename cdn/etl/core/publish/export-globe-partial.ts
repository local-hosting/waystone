/**
 * Re-export one CDN layer group into an existing build (no destRoot wipe).
 */

import * as fs from 'fs';
import * as path from 'path';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { printSuccess } from '../../src/pipeline/log.js';
import { printSectionBox } from '../../src/pipeline/section-box.js';
import { canadaAdapterPaths } from '../../adapters/canada/paths.js';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { CDN_BUILD, US_CROSSWALK_BUILD } from '../../src/repo-paths.js';
import { exportStateBoundaries } from '../../layers/state/export-state-boundaries.js';
import { exportCellLayerBundles } from '../../layers/cell/export-cell-layers.js';
import { writeLegacyCompatDistAssets } from '../deploy/write-legacy-compat-assets.js';
import { buildCdnStatesCollection } from '../../layers/state/state-cdn-feature.js';
import { readStateFeatures, resolveShapesCdnStatesSrc } from '../../layers/state/states-source.js';
import { resolveShapesCdnCountiesSrc } from '../../layers/county/counties-source.js';
import { buildStateIndexesFromCounties } from '../../layers/state/states-index.js';
import type { CountyFeature } from '../../src/types/county-feature.js';
import { validateShapesCdnStatesDocument } from '../deploy/validate-globe-shapes.js';
import { buildCanadaProvinceCdnCollection } from '../../layers/province/canada-province-cdn-feature.js';
import { exportCensusPlaces, hasUsPlacesIngest } from '../../layers/city/export-census-places.js';
import {
  buildGlobeBrowseByCountryCatalog,
  writeCanadaNamespaceIndexes,
  writeJapanNamespaceIndexes,
  writeUkNamespaceIndexes,
  writeUsCityBrowseIndexes,
} from './globe-namespace.js';
import { hasCanadaProvinceData, hasJapanPrefectureData, hasUkNationData } from './dist-build-scope.js';
import { japanAdapterPaths } from '../../adapters/japan/paths.js';
import { ukAdapterPaths } from '../../adapters/uk/paths.js';
import { buildJapanPrefectureCdnCollection } from '../../layers/prefecture/japan-prefecture-cdn-feature.js';
import { buildUkNationCdnCollection } from '../../layers/nation/uk-nation-cdn-feature.js';
import {
  logCellLayerExport,
  logCityExport,
  logStatesExport,
} from './export-globe-log.js';
import { ensureDir, writeJson } from '../../src/fs/io.js';
import { globeCountryRelPath } from '../../../app/paths-node.js';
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

function writeBrowseCountryCatalog(destRoot: string): void {
  const includeUs = fs.existsSync(path.join(destRoot, globeCountryRelPath('us', 'index.json')));
  const includeCanada = fs.existsSync(path.join(destRoot, globeCountryRelPath('ca', 'index.json')));
  const includeUk = fs.existsSync(path.join(destRoot, globeCountryRelPath('gb', 'index.json')));
  const includeJapan = fs.existsSync(path.join(destRoot, globeCountryRelPath('jp', 'index.json')));
  ensureDir(path.join(destRoot, 'country'));
  writeJson(
    path.join(destRoot, 'country', 'index.json'),
    buildGlobeBrowseByCountryCatalog({ includeUs, includeCanada, includeUk, includeJapan })
  );
}

export async function runCanadaCdnPartial(options: { destRoot?: string } = {}): Promise<void> {
  const destRoot = options.destRoot ?? CDN_BUILD;

  if (!hasCanadaProvinceData()) {
    throw new Error(
      'cdn partial export: Canada ingest required — run: yarn shapes sync canada-pr'
    );
  }

  printSectionBox('Globe CDN', 'partial · canada');

  fs.mkdirSync(destRoot, { recursive: true });

  const canadaStatesCollection = buildCanadaProvinceCdnCollection(
    readStateFeatures(canadaAdapterPaths.statesAll)
  );
  const canadaStatesSourceMtimeMs = fs.statSync(canadaAdapterPaths.statesAll).mtimeMs;
  const canadaStateExport = exportStateBoundaries({
    destRoot,
    statesCollection: canadaStatesCollection,
    country: 'ca',
    sourceMtimeMs: canadaStatesSourceMtimeMs,
  });
  logStatesExport(canadaStatesCollection.features.length, canadaStateExport, 'ca');

  let provinceCatalogs: Awaited<ReturnType<typeof exportCensusPlaces>>['stateCatalogs'] = [];
  const canadaPlacesSrc = canadaAdapterPaths.places;
  if (fs.existsSync(canadaPlacesSrc)) {
    const canadaExport = exportCensusPlaces({
      destRoot,
      placesSrc: canadaPlacesSrc,
      country: 'ca',
      writeBulk: true,
    });
    provinceCatalogs = canadaExport.stateCatalogs;
    if (canadaExport.totalPlaces > 0) {
      logCityExport(canadaExport.totalPlaces, canadaExport.stateCatalogs, 'ca');
    }
  } else {
    console.log('  places skipped — run yarn shapes sync canada-csd for city shards');
  }

  writeCanadaNamespaceIndexes({
    destRoot,
    provinceCatalogs,
    provinceFeatures: canadaStatesCollection.features as Feature<Polygon | MultiPolygon>[],
  });
  writeBrowseCountryCatalog(destRoot);

  printGlobeAssetSummary(destRoot);
  printSuccess(`globe dist partial export done (canada) → ${path.relative(process.cwd(), destRoot)}`);
}



export async function runUkCdnPartial(options: { destRoot?: string } = {}): Promise<void> {
  const destRoot = options.destRoot ?? CDN_BUILD;

  if (!hasUkNationData()) {
    throw new Error('cdn partial export: UK ingest required — run: yarn shapes sync uk-nations');
  }

  printSectionBox('Globe CDN', 'partial · uk');

  fs.mkdirSync(destRoot, { recursive: true });

  const ukNationsCollection = buildUkNationCdnCollection(
    readStateFeatures(ukAdapterPaths.statesAll)
  );
  const ukSourceMtimeMs = fs.statSync(ukAdapterPaths.statesAll).mtimeMs;
  const ukExport = exportStateBoundaries({
    destRoot,
    statesCollection: ukNationsCollection,
    country: 'gb',
    sourceMtimeMs: ukSourceMtimeMs,
  });
  logStatesExport(ukNationsCollection.features.length, ukExport, 'gb');

  writeUkNamespaceIndexes({
    destRoot,
    nationFeatures: ukNationsCollection.features as Feature<Polygon | MultiPolygon>[],
  });
  writeBrowseCountryCatalog(destRoot);

  printGlobeAssetSummary(destRoot);
  printSuccess(`globe dist partial export done (uk) → ${path.relative(process.cwd(), destRoot)}`);
}

export async function runJapanCdnPartial(options: { destRoot?: string } = {}): Promise<void> {
  const destRoot = options.destRoot ?? CDN_BUILD;

  if (!hasJapanPrefectureData()) {
    throw new Error(
      'cdn partial export: Japan ingest required — run: yarn shapes sync japan-prefectures'
    );
  }

  printSectionBox('Globe CDN', 'partial · japan');

  fs.mkdirSync(destRoot, { recursive: true });

  const japanCollection = buildJapanPrefectureCdnCollection(
    readStateFeatures(japanAdapterPaths.statesAll)
  );
  const japanSourceMtimeMs = fs.statSync(japanAdapterPaths.statesAll).mtimeMs;
  const japanExport = exportStateBoundaries({
    destRoot,
    statesCollection: japanCollection,
    country: 'jp',
    sourceMtimeMs: japanSourceMtimeMs,
  });
  logStatesExport(japanCollection.features.length, japanExport, 'jp');

  writeJapanNamespaceIndexes({
    destRoot,
    prefectureFeatures: japanCollection.features as Feature<Polygon | MultiPolygon>[],
  });
  writeBrowseCountryCatalog(destRoot);

  printGlobeAssetSummary(destRoot);
  printSuccess(`globe dist partial export done (japan) → ${path.relative(process.cwd(), destRoot)}`);
}

export async function runShapesCdnPartial(options: {
  step: GlobeBuildStepId | 'canada' | 'uk' | 'japan';
  destRoot?: string;
  usCrosswalkBuild?: string;
  countiesSrc?: string;
}): Promise<void> {
  if (options.step === 'canada') {
    await runCanadaCdnPartial({ destRoot: options.destRoot });
    return;
  }
  if (options.step === 'uk') {
    await runUkCdnPartial({ destRoot: options.destRoot });
    return;
  }
  if (options.step === 'japan') {
    await runJapanCdnPartial({ destRoot: options.destRoot });
    return;
  }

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
    case 'cities': {
      if (!hasUsPlacesIngest()) {
        throw new Error(
          'cdn partial export: places ingest required — run: yarn shapes sync tiger-place --all'
        );
      }
      const countiesFeatures = readCountyFeaturesForExport(usCrosswalkBuild, options.countiesSrc);
      const { statesIndex } = buildStateIndexesFromCounties(countiesFeatures);
      const placesMtimeMs = fs.statSync(censusAdapterPaths.places).mtimeMs;
      const placeExport = exportCensusPlaces({ destRoot, writeBulk: true });
      if (placeExport.totalPlaces > 0) {
        logCityExport(placeExport.totalPlaces, placeExport.stateCatalogs);
      }
      writeUsCityBrowseIndexes({
        destRoot,
        statesIndex,
        cityStateCatalogs: placeExport.stateCatalogs,
        catalogSourceMtimeMs: placesMtimeMs,
      });
      break;
    }
    default:
      throw new Error(`cdn partial export: step "${step}" is not available for --only`);
  }

  printGlobeAssetSummary(destRoot);

  printSuccess(`globe dist partial export done (${step}) → ${path.relative(process.cwd(), destRoot)}`);
}
