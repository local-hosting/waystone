/**
 * Derive geo-index — catalog for global H3 crosswalk CDN paths.
 */

import * as fs from 'fs';
import * as path from 'path';
import { GEO_INDEX_BUILD, H3_RES_SYNC, GEO_PIPELINE_ROOT } from '../../repo-paths.js';
import { readJson, writeJson } from '../../fs/io.js';
import type { H3CrosswalkBuildMeta } from '../../crosswalk/h3-crosswalk-build.js';
import { shortPath, stepLog } from '../../pipeline/log.js';

export type GeoIndexCatalogV1 = {
  packageId: 'geo-index';
  version: 1;
  description: string;
  geokit: string;
  cdn: {
    cellCrosswalkIndex: string;
    crosswalkByStem: string;
  };
  crosswalks: string[];
  syncShard: {
    resolution: number;
    cells: number;
  };
  meta: H3CrosswalkBuildMeta;
};

export function buildGeoIndexCatalog(): void {
  const log = stepLog('derive', 'geo-index');
  const crosswalkMetaPath = path.join(GEO_INDEX_BUILD, 'crosswalks/meta.json');
  if (!fs.existsSync(crosswalkMetaPath)) {
    throw new Error(`derive geo-index: run crosswalk first — missing ${crosswalkMetaPath}`);
  }
  const meta = readJson<H3CrosswalkBuildMeta>(crosswalkMetaPath);

  const catalog: GeoIndexCatalogV1 = {
    packageId: 'geo-index',
    version: 1,
    description: 'Global H3 cell crosswalk index (resolution rollups).',
    geokit: '@doppler-group/geokit/core',
    cdn: {
      cellCrosswalkIndex: '/h3/index.json',
      crosswalkByStem: '/h3/crosswalks/{stem}.json',
    },
    crosswalks: ['h3-r5-to-zips', 'h3-r3-to-zips', 'h3-r4-to-zips', 'meta'],
    syncShard: {
      resolution: H3_RES_SYNC,
      cells: meta.h3R5CellCount,
    },
    meta,
  };

  const catalogPath = path.join(GEO_INDEX_BUILD, 'catalog.json');
  writeJson(catalogPath, catalog);
  log.line(`output: ${shortPath(catalogPath, GEO_PIPELINE_ROOT)}`);
  log.file('catalog', catalogPath);
  log.done(`geo-index catalog v${catalog.version}`);
}
