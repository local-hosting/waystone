/**
 * Derive us-geo-index — county shapes + catalog.json (DMA shapes live in nielsen adapter).
 */

import * as fs from 'fs';
import * as path from 'path';
import { GEOREF_BUILD, H3_RES_SYNC, GEO_PIPELINE_ROOT } from '../../repo-paths.js';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { ensureDir, readJson, writeJson } from '../../fs/io.js';
import { resolveCountiesPathForBuild } from '../../georef/paths.js';
import type { CountyFeature } from '../../types/county-feature.js';
import {
  globeCountiesBulkUrl,
  globeStateLayerIndexUrl,
  globeCountyShapeUrl,
  globeZipH3IndexUrl,
  globeGeorefCrosswalkUrl,
} from '../../../../host/paths-node.js';
import type { GeorefCatalogMeta, GeorefCatalogV3 } from '../../types/georef-catalog.js';
import { shortPath, stepLog } from '../../pipeline/log.js';
import { buildDmaRegionMap, writeDmaRegionMap } from '../../georef/dma-region.js';
import { GEOREF_US_REGIONS } from '../../types/georef-regions.js';

export function buildGeorefShapes(): void {
  const log = stepLog('derive', 'us-geo-index');
  const shapesDir = path.join(GEOREF_BUILD, 'shapes');
  log.line(`output: ${shortPath(shapesDir, GEO_PIPELINE_ROOT)}`);

  const crosswalkMetaPath = path.join(GEOREF_BUILD, 'crosswalks/meta.json');
  if (!fs.existsSync(crosswalkMetaPath)) {
    throw new Error(
      `derive us-geo-index: run crosswalk first — missing ${crosswalkMetaPath}`
    );
  }
  const meta = readJson<GeorefCatalogMeta>(crosswalkMetaPath);

  const countiesPath = resolveCountiesPathForBuild();
  if (!fs.existsSync(countiesPath)) {
    throw new Error(`derive us-geo-index: missing counties at ${countiesPath}`);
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

  const dmaRegion = buildDmaRegionMap(path.join(GEOREF_BUILD, 'crosswalks'));
  writeDmaRegionMap(dmaRegion, path.join(GEOREF_BUILD, 'crosswalks/dma-region.json'));

  const catalog: GeorefCatalogV3 = {
    packageId: 'us-geo-index',
    version: 4,
    description:
      'US georef: ZIP/DMA/county crosswalks and shapes on Globe CDN (H3 rollups in geo-index).',
    geokit: '@geokit/core',
    regions: [...GEOREF_US_REGIONS],
    cdn: {
      countiesAll: globeCountiesBulkUrl(),
      countyByFips: globeCountyShapeUrl('{fips}'),
      statesIndex: globeStateLayerIndexUrl(),
      zipH3Index: globeZipH3IndexUrl(),
      crosswalkByStem: globeGeorefCrosswalkUrl('{stem}'),
      cellCrosswalkIndex: '/h3/index.json',
    },
    dependsOn: ['geo-index'],
    crosswalks: [
      'zip-to-h3-r5',
      'dma-to-counties',
      'county-to-dma',
      'dma-region',
      'place-to-dma',
    ],
    shapes: ['counties/all'],
    syncShard: {
      resolution: H3_RES_SYNC,
      cells: meta.h3R5CellCount,
    },
    meta,
  };
  const catalogPath = path.join(GEOREF_BUILD, 'catalog.json');
  writeJson(catalogPath, catalog);
  log.file('catalog', catalogPath);

  log.done(`counties normalized, sync shard r${H3_RES_SYNC} × ${meta.h3R5CellCount} cells`);
}
