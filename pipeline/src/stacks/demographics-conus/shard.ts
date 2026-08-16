/**
 * Build demographics-conus → adapters/census/build/demographics-conus (ZIP rows → H3 r5 cells).
 */

import * as fs from 'fs';
import * as path from 'path';
import { buildDmaCatalog } from '../../census/market-catalog.js';
import { loadCensusZipDemographics } from '../../census/load-zip-demographics.js';
import {
  DEMOGRAPHICS_BUILD,
  CENSUS_ZIPS_PATH,
  GEOREF_BUILD,
  H3_RES_SYNC,
  GEO_PIPELINE_ROOT,
} from '../../repo-paths.js';
import { ensureDir, readJson, writeJson } from '../../fs/io.js';
import { zipToH3ParentCell } from '../../georef/crosswalks.js';
import type { DemographicsCatalogV1 } from '../../lockers/index.js';
import { compactH3CellId } from '../../lockers/index.js';
import { buildZipToStateMap, US_STATE_ABBRS } from '../../census/zip-to-state.js';
import { shortPath, stepLog } from '../../pipeline/log.js';

type ZipAttrs = Record<string, unknown>;

export function buildDemographicsConus(): void {
  const log = stepLog('shard', 'demographics-conus');
  log.line(`output: ${shortPath(DEMOGRAPHICS_BUILD, GEO_PIPELINE_ROOT)}`);

  const zipToH3Path = path.join(GEOREF_BUILD, 'crosswalks/zip-to-h3-r5.json');
  if (!fs.existsSync(zipToH3Path)) {
    throw new Error('Run georef crosswalk first (missing zip-to-h3-r5 crosswalk)');
  }
  log.file('crosswalk', zipToH3Path);
  const zipToH3R5 = readJson<Record<string, string>>(zipToH3Path);

  const zipRows = loadCensusZipDemographics();
  if (Object.keys(zipRows).length === 0) {
    throw new Error('No ZIP demographics — run: yarn ingest census --fetch -- --zips');
  }
  log.file('zips', CENSUS_ZIPS_PATH);

  const cellsDir = path.join(DEMOGRAPHICS_BUILD, 'cells');
  if (fs.existsSync(cellsDir)) {
    for (const file of fs.readdirSync(cellsDir)) {
      if (file.endsWith('.json')) {
        fs.unlinkSync(path.join(cellsDir, file));
      }
    }
  } else {
    ensureDir(cellsDir);
  }

  const byCell = new Map<string, Record<string, ZipAttrs>>();
  let zipCount = 0;
  let missingShard = 0;

  for (const [zip, attrs] of Object.entries(zipRows)) {
    const fullCell = zipToH3ParentCell(zip, undefined, zipToH3R5, H3_RES_SYNC);
    if (!fullCell) {
      missingShard++;
      continue;
    }
    const cell = compactH3CellId(fullCell);
    let cellBucket = byCell.get(cell);
    if (!cellBucket) {
      cellBucket = {};
      byCell.set(cell, cellBucket);
    }
    cellBucket[zip] = attrs;
    zipCount++;
  }

  for (const [cell, zips] of byCell) {
    writeJson(path.join(cellsDir, `${cell}.json`), {
      cellId: cell,
      resolution: H3_RES_SYNC,
      zips,
    });
  }

  const { markets, marketCells } = buildDmaCatalog(zipRows, zipToH3R5, H3_RES_SYNC);
  const statesDir = path.join(DEMOGRAPHICS_BUILD, 'states');
  if (fs.existsSync(statesDir)) {
    for (const file of fs.readdirSync(statesDir)) {
      if (file.endsWith('.json')) fs.unlinkSync(path.join(statesDir, file));
    }
  } else {
    ensureDir(statesDir);
  }

  const zipToState = buildZipToStateMap(Object.keys(zipRows), zipToH3R5);
  const byState = new Map<string, Record<string, ZipAttrs>>();
  for (const [zip, attrs] of Object.entries(zipRows)) {
    const st = zipToState[zip];
    if (!st) continue;
    let bucket = byState.get(st);
    if (!bucket) {
      bucket = {};
      byState.set(st, bucket);
    }
    bucket[zip] = attrs;
  }

  const states = [...byState.keys()].sort();
  const stateZipCount: Record<string, number> = {};
  for (const st of states) {
    const zips = byState.get(st)!;
    stateZipCount[st] = Object.keys(zips).length;
    writeJson(path.join(statesDir, `${st}.json`), { state: st, zips });
  }


  const marketsDir = path.join(DEMOGRAPHICS_BUILD, 'markets');
  if (fs.existsSync(marketsDir)) {
    for (const file of fs.readdirSync(marketsDir)) {
      if (file.endsWith('.json')) {
        fs.unlinkSync(path.join(marketsDir, file));
      }
    }
  } else {
    ensureDir(marketsDir);
  }

  for (const [slug, cellIds] of Object.entries(marketCells)) {
    const zips: Record<string, ZipAttrs> = {};
    for (const cellId of cellIds) {
      const bucket = byCell.get(compactH3CellId(cellId));
      if (bucket) {
        Object.assign(zips, bucket);
      }
    }
    writeJson(path.join(marketsDir, `${slug}.json`), {
      dmaSlug: slug,
      resolution: H3_RES_SYNC,
      cells: cellIds.map((cellId) => compactH3CellId(cellId)),
      zips,
    });
  }

  const catalog: DemographicsCatalogV1 = {
    packageId: 'demographics-conus',
    version: 1,
    description:
      'ACS 5-year attributes by ZCTA5, bundled by US state (admin1). DMA + H3 cell shards remain for legacy publish.',
    dependsOn: ['georef-conus'],
    geokit: '@doppler-group/geokit',
    deliveryUnit: 'admin1',
    lockerKeys: {
      catalog: 'census.catalog.v1',
      market: 'census.dma.v1',
      cell: 'census.zips',
      state: 'census.state.v1',
    },
    states,
    stateZipCount,
    markets,
    marketCells,
    marketCount: Object.keys(marketCells).length,
    cellCount: byCell.size,
    zipCount,
    missingShard,
  };
  writeJson(path.join(DEMOGRAPHICS_BUILD, 'catalog.json'), catalog);
  writeJson(path.join(DEMOGRAPHICS_BUILD, 'market-cells.json'), catalog.marketCells);

  log.dir('cells', cellsDir, (name) => name.endsWith('.json'));
  log.dir('markets', marketsDir, (name) => name.endsWith('.json'));
  log.line(`${zipCount} ZIP rows → ${Object.keys(marketCells).length} DMA bundles (${byCell.size} H3-r${H3_RES_SYNC} cell shards)`);
  if (missingShard > 0) {
    log.warn(`${missingShard} ZIP rows skipped (no H3 shard)`);
  }
  log.file('catalog', path.join(DEMOGRAPHICS_BUILD, 'catalog.json'));
  log.done(
    `${Object.keys(marketCells).length} DMA bundles, ${byCell.size} H3 cells, ${zipCount} ZIP rows`,
    'publish census-{dma} lockers'
  );
}
