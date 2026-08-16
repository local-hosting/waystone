/**
 * Derive georef-conus — county shapes + catalog.json (DMA shapes live in nielsen adapter).
 */

import * as fs from 'fs';
import * as path from 'path';
import { GEOREF_BUILD, H3_RES_SYNC, GEO_PIPELINE_ROOT } from '../../repo-paths.js';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { ensureDir, readJson, writeJson } from '../../fs/io.js';
import { resolveCountiesPathForBuild } from '../../georef/paths.js';
import type { CountyFeature } from '../../types/county-feature.js';
import {
  globeAdminCountiesAllUrl,
  globeAdminStatesIndexUrl,
  globeCountyShapeUrl,
} from '../../../../host/paths-node.js';
import type { GeorefCatalogMeta, GeorefCatalogV3 } from '../../lockers/types/catalog.js';
import { shortPath, stepLog } from '../../pipeline/log.js';
import { buildDmaRegionMap, writeDmaRegionMap } from '../../georef/dma-region.js';
import { GEOREF_US_REGIONS } from '../../types/georef-regions.js';

export function buildGeorefShapes(): void {
  const log = stepLog('derive', 'georef-conus');
  const shapesDir = path.join(GEOREF_BUILD, 'shapes');
  log.line(`output: ${shortPath(shapesDir, GEO_PIPELINE_ROOT)}`);

  const crosswalkMetaPath = path.join(GEOREF_BUILD, 'crosswalks/meta.json');
  if (!fs.existsSync(crosswalkMetaPath)) {
    throw new Error(
      `derive georef-conus: run crosswalk first — missing ${crosswalkMetaPath}`
    );
  }
  const meta = readJson<GeorefCatalogMeta>(crosswalkMetaPath);

  const countiesPath = resolveCountiesPathForBuild();
  if (!fs.existsSync(countiesPath)) {
    throw new Error(`derive georef-conus: missing counties at ${countiesPath}`);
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
    packageId: 'georef-conus',
    version: 3,
    description:
      'CONUS georef: geo-catalog maps H3 r5 → region; geo payloads in geo-region-{id} lockers.',
    geokit: '@doppler-group/geokit',
    regions: [...GEOREF_US_REGIONS],
    lockerKeys: {
      catalog: 'georef.catalog.v1',
      crosswalks: 'georef.crosswalk.{name}',
      h3RegionIndex: 'georef.index.h3-r5-region',
      dmaMarketsIndex: 'georef.index.dma-markets.v1',
      regionLocker: 'geo-region-{regionId}',
      dmaPmtiles: 'georef.shape.dma.pmtiles',
    },
    cdn: {
      countiesAll: globeAdminCountiesAllUrl(),
      countyByFips: globeCountyShapeUrl('{fips}'),
      statesIndex: globeAdminStatesIndexUrl(),
    },
    crosswalks: [
      'h3-r5-to-zips',
      'zip-to-h3-r5',
      'h3-r4-to-zips',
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
