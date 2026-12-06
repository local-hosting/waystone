/**
 * Derive us-crosswalk — county shapes + catalog.json (DMA shapes live in nielsen adapter).
 */

import * as fs from 'fs';
import * as path from 'path';
import { US_CROSSWALK_BUILD, H3_INDEX_BUILD, H3_RES_SYNC, GEO_PIPELINE_ROOT } from '../../repo-paths.js';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { ensureDir, readJson, writeJson } from '../../fs/io.js';
import { resolveCountiesPathForBuild } from '../../crosswalk/paths.js';
import type { CountyFeature } from '../../types/county-feature.js';
import {
  globeCountiesBulkUrl,
  globeStateLayerIndexUrl,
  globeCountyShapeUrl,
  globeZipH3IndexUrl,
  globeShapesCrosswalkUrl,
} from '../../../../app/paths-node.js';
import type { CrosswalkCatalogMeta, CrosswalkCatalogV3 } from '../../types/crosswalk-catalog.js';
import { shortPath, stepLog } from '../../pipeline/log.js';
import { buildDmaRegionMap, writeDmaRegionMap } from '../../crosswalk/dma-region.js';
import { codegenWaystoneCrosswalk } from '../../../core/crosswalk/codegen-waystone-crosswalk.js';
import { US_MAP_REGIONS } from '../../types/us-map-regions.js';

export function buildUsCrosswalkShapes(): void {
  const log = stepLog('derive', 'us-crosswalk');
  const shapesDir = path.join(US_CROSSWALK_BUILD, 'shapes');
  log.line(`output: ${shortPath(shapesDir, GEO_PIPELINE_ROOT)}`);

  const crosswalkMetaPath = path.join(H3_INDEX_BUILD, 'crosswalks/meta.json');
  if (!fs.existsSync(crosswalkMetaPath)) {
    throw new Error(
      `derive us-crosswalk: run crosswalk first — missing ${crosswalkMetaPath}`
    );
  }
  const meta = readJson<CrosswalkCatalogMeta>(crosswalkMetaPath);

  const countiesPath = resolveCountiesPathForBuild();
  if (!fs.existsSync(countiesPath)) {
    throw new Error(`derive us-crosswalk: missing counties at ${countiesPath}`);
  }

  ensureDir(shapesDir);

  const countyData = readJson<{ features: CountyFeature[] }>(countiesPath);
  const countiesDest = path.join(shapesDir, 'counties', 'all.json');
  writeJson(countiesDest, countyData);
  log.file('counties', countiesDest);

  const statesSrc = censusAdapterPaths.statesAll;
  if (fs.existsSync(statesSrc)) {
    const stateData = readJson<{ features: unknown[] }>(statesSrc);
    const statesDest = path.join(shapesDir, 'states', 'all.json');
    writeJson(statesDest, stateData);
    log.file('states', statesDest);
  }

  const dmaRegion = buildDmaRegionMap({ crosswalksDir: path.join(US_CROSSWALK_BUILD, 'crosswalks') });
  writeDmaRegionMap(dmaRegion, path.join(US_CROSSWALK_BUILD, 'crosswalks/dma-region.json'));

  const catalog: CrosswalkCatalogV3 = {
    packageId: 'us-crosswalk',
    version: 4,
    description:
      'US crosswalk: ZIP/DMA/county crosswalks and shapes on Globe CDN (H3 rollups in h3-index).',
    waystone: '@local-hosting/waystone/core',
    regions: [...US_MAP_REGIONS],
    cdn: {
      countiesAll: globeCountiesBulkUrl(),
      countyByFips: globeCountyShapeUrl('{fips}'),
      statesIndex: globeStateLayerIndexUrl(),
      zipH3Index: globeZipH3IndexUrl(),
      crosswalkByStem: globeShapesCrosswalkUrl('{stem}'),
      cellCrosswalkIndex: '/h3/index.json',
    },
    dependsOn: ['h3-index'],
    /** Full compile set (codegen → @local-hosting/waystone/crosswalk). CDN publish is subset — see US_CROSSWALK_CDN_STEMS. */
    crosswalks: [
      'zip-to-h3-r5',
      'h3-to-dma',
      'dma-to-counties',
      'county-to-dma',
      'dma-region',
      'place-to-dma',
      'tract-to-h3-r1',
      'h3-r1-to-tracts',
    ],
    shapes: ['counties/all'],
    syncShard: {
      resolution: H3_RES_SYNC,
      cells: meta.h3R5CellCount,
    },
    meta,
  };
  const catalogPath = path.join(US_CROSSWALK_BUILD, 'catalog.json');
  writeJson(catalogPath, catalog);
  log.file('catalog', catalogPath);

  codegenWaystoneCrosswalk({ usCrosswalkBuild: US_CROSSWALK_BUILD, h3IndexBuild: H3_INDEX_BUILD });

  log.done(`counties normalized, sync shard r${H3_RES_SYNC} × ${meta.h3R5CellCount} cells`);
}
